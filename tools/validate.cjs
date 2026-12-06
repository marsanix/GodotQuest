/* Validasi konten kursus: jalankan semua solusi latihan dan cek kuis. */
const { COURSE, ALL_LESSONS } = require('../assets/js/data.js');
const Engine = require('../assets/js/engine.js');

function normalize(output) {
  const lines = output.map((line) => String(line).replace(/\s+$/, ''));
  while (lines.length && lines[lines.length - 1] === '') lines.pop();
  return lines;
}

let failures = 0;
let checked = 0;
const ids = new Set();

for (const lesson of ALL_LESSONS) {
  if (ids.has(lesson.id)) {
    console.error(`DUPLIKAT id: ${lesson.id}`);
    failures++;
  }
  ids.add(lesson.id);

  if (lesson.type === 'code' && lesson.task) {
    checked++;
    const result = Engine.run(lesson.task.solution);
    const expected = normalize(lesson.task.expectedOutput);
    const actual = normalize(result.output);
    const pass = result.ok && JSON.stringify(actual) === JSON.stringify(expected);
    if (!pass) {
      failures++;
      console.error(`FAIL solution: ${lesson.id}`);
      console.error('  engine:', JSON.stringify(result, null, 2));
      console.error('  expected:', JSON.stringify(expected));
      console.error('  actual:  ', JSON.stringify(actual));
    } else {
      console.log(`OK   ${lesson.id}`);
    }

    const starter = Engine.run(lesson.task.starter);
    const starterPass = starter.ok && JSON.stringify(normalize(starter.output)) === JSON.stringify(expected);
    if (starterPass) {
      failures++;
      console.error(`FAIL starter already passes: ${lesson.id}`);
    }
  }

  if (lesson.type === 'quiz') {
    if (!Array.isArray(lesson.quiz) || lesson.quiz.length === 0) {
      failures++;
      console.error(`FAIL quiz kosong: ${lesson.id}`);
    } else {
      lesson.quiz.forEach((q, index) => {
        if (!Array.isArray(q.options) || q.answer < 0 || q.answer >= q.options.length) {
          failures++;
          console.error(`FAIL jawaban kuis tidak valid: ${lesson.id} pertanyaan ${index + 1}`);
        }
      });
      checked++;
      console.log(`OK   ${lesson.id} (${lesson.quiz.length} pertanyaan)`);
    }
  }

  if (lesson.demo) {
    const allowed = ['platformer', 'pendar', 'gravity'];
    if (!allowed.includes(lesson.demo.type)) {
      failures++;
      console.error(`FAIL tipe demo tidak dikenal: ${lesson.id} (${lesson.demo.type})`);
    }
    if (!lesson.demo.title || !lesson.demo.text) {
      failures++;
      console.error(`FAIL demo tanpa judul/deskripsi: ${lesson.id}`);
    }
    checked++;
    console.log(`OK   ${lesson.id} (demo ${lesson.demo.type})`);
  }
}

console.log(`\n${ALL_LESSONS.length} pelajaran, ${checked} pemeriksaan konten.`);
if (failures) {
  console.error(`${failures} masalah ditemukan.`);
  process.exit(1);
} else {
  console.log('Semua konten valid.');
}
