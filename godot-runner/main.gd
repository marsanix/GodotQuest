extends Node2D

const VIEW_SIZE := Vector2(640, 360)
const BG_COLOR := Color("#070d18")
const PANEL_COLOR := Color("#0d192b")
const BORDER_COLOR := Color("#1b2d4a")
const ACCENT := Color("#67e8f9")

class RuntimeLogger extends Logger:
	var _mutex := Mutex.new()
	var _messages: Array[Dictionary] = []

	func _log_message(message: String, error: bool) -> void:
		_push(message, error)

	func _log_error(
		_function: String,
		file: String,
		line: int,
		code: String,
		rationale: String,
		_editor_notify: bool,
		_error_type: int,
		_script_backtraces: Array[ScriptBacktrace]
	) -> void:
		var text := rationale
		if text.is_empty():
			text = code
		if text.is_empty():
			text = "Godot error"
		if file != "":
			text = "%s (%s:%d)" % [text, file, line]
		_push(text, true)

	func _push(text: String, error: bool) -> void:
		_mutex.lock()
		_messages.append({"text": text, "error": error})
		_mutex.unlock()

	func drain() -> Array[Dictionary]:
		_mutex.lock()
		var out := _messages
		_messages = []
		_mutex.unlock()
		return out

	func clear() -> void:
		_mutex.lock()
		_messages.clear()
		_mutex.unlock()


var _window = null
var _receive_callback = null
var _user_node: Node2D = null
var _logger: RuntimeLogger = null
var _capture_logs := false
var _output_count := 0


func _ready() -> void:
	_setup_actions()
	if OS.has_feature("web"):
		_window = JavaScriptBridge.get_interface("window")
		_receive_callback = JavaScriptBridge.create_callback(_on_receive_code)
		_window.lgoReceiveCode = _receive_callback
		if OS.has_method("add_logger"):
			_logger = RuntimeLogger.new()
			OS.add_logger(_logger)
		_send({"type": "ready", "version": Engine.get_version_info().string})
	queue_redraw()


func _setup_actions() -> void:
	var actions = {
		"kiri": [KEY_LEFT, KEY_A],
		"kanan": [KEY_RIGHT, KEY_D],
		"atas": [KEY_UP, KEY_W],
		"bawah": [KEY_DOWN, KEY_S],
		"lompat": [KEY_SPACE],
	}
	for action in actions:
		if not InputMap.has_action(action):
			InputMap.add_action(action)
		for key in actions[action]:
			var event := InputEventKey.new()
			event.physical_keycode = key
			InputMap.action_add_event(action, event)


func _on_receive_code(args: Array) -> void:
	if args.is_empty():
		_send({"type": "error", "message": "Kode kosong."})
		return
	_run_code(str(args[0]))


func _process(_delta: float) -> void:
	if _logger == null:
		return

	for entry in _logger.drain():
		if not _capture_logs:
			continue
		_output_count += 1
		if _output_count > 500:
			if _output_count == 501:
				_send({"type": "error", "message": "Output terlalu banyak. Periksa kemungkinan loop."})
			continue
		_send({"type": "output", "text": entry["text"], "error": entry["error"]})


func _run_code(source: String) -> void:
	_capture_logs = true
	_output_count = 0
	if _logger != null:
		_logger.clear()

	if is_instance_valid(_user_node):
		_user_node.queue_free()
		_user_node = null

	_send({"type": "running"})

	var script := GDScript.new()
	script.source_code = source
	var error := script.reload()
	if error != OK:
		_send({
			"type": "error",
			"message": "Gagal mengompilasi script (kode error %d). Periksa console." % error
		})
		return

	var node := Node2D.new()
	node.set_script(script)
	add_child(node)
	_user_node = node
	_send({"type": "ran"})


func _send(payload: Dictionary) -> void:
	if _window == null:
		return
	payload["sender"] = "lgo-godot"
	_window.parent.postMessage(JSON.stringify(payload), "*")


func _draw() -> void:
	draw_rect(Rect2(Vector2.ZERO, VIEW_SIZE), BG_COLOR)
	draw_rect(Rect2(8, 8, VIEW_SIZE.x - 16, VIEW_SIZE.y - 16), PANEL_COLOR)
	draw_rect(
		Rect2(8, 8, VIEW_SIZE.x - 16, VIEW_SIZE.y - 16),
		BORDER_COLOR,
		false,
		1.0
	)
	draw_string(
		ThemeDB.fallback_font,
		Vector2(24, 36),
		"Godot Runtime",
		HORIZONTAL_ALIGNMENT_LEFT,
		-1,
		16,
		ACCENT
	)
