import { before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { call, clientCookie, db, makeAdminCookie, makeClient, onCleanup, registerCleanup } from "./helpers";
import { findQuiz } from "../../src/lib/quizzes";

registerCleanup();

const COURSE = "tarot-complete-course";
const LESSONS = ["major-arcana-quiz", "suit-of-wands-quiz", "suit-of-cups-quiz", "suit-of-swords-quiz", "suit-of-pentacles-quiz", "court-cards-quiz"];

describe("Course quizzes", () => {
  let cookie = "", enrollmentId = "";
  before(async () => {
    const c = await makeClient("quiz");
    cookie = clientCookie(c);
    const { data: course } = await db.from("courses").select("id").eq("slug", COURSE).maybeSingle();
    assert.ok(course, `the ${COURSE} course must be seeded in the test database (node scripts/seed-divination-courses.mjs)`);
    const { data: e } = await db.from("enrollments").insert({ client_id: c.id, course_id: course.id, status: "active" }).select("id").single();
    enrollmentId = e!.id;
    onCleanup(async () => { await db.from("enrollments").delete().eq("id", enrollmentId); });
  });

  for (const lesson of LESSONS) {
    const quiz = findQuiz(COURSE, lesson)!;
    const url = `/api/client/learning/${COURSE}/lessons/${lesson}`;
    const answers = Object.fromEntries(quiz.questions.map((q) => [q.id, q.answer]));

    describe(lesson, () => {
      it("has well-formed questions", () => {
        assert.equal(new Set(quiz.questions.map((q) => q.id)).size, quiz.questions.length, "unique ids");
        for (const q of quiz.questions) {
          assert.equal(q.options.length, 4, q.id); assert.equal(new Set(q.options).size, 4, q.id + " duplicate options");
          assert.ok(q.answer >= 0 && q.answer < 4 && q.explain.length > 10, q.id);
        }
      });
      it("serves the questions without the answers", async () => {
        const g = await call(url, { cookie });
        assert.equal(g.status, 200); assert.equal(g.json.quiz.questions.length, quiz.questions.length);
        assert.ok(!g.text.includes('"answer"') && !g.text.includes('"explain"'));
      });
      it("cannot be completed without passing", async () => {
        assert.equal((await call(`${url}/complete`, { cookie, method: "POST" })).status, 400);
        const blank = await call(`${url}/quiz`, { cookie, method: "POST", body: { answers: {} } });
        assert.equal(blank.json.score, 0); assert.equal(blank.json.completed, false);
        const wrong = { ...answers }; for (const q of quiz.questions.slice(0, Math.ceil(quiz.questions.length * 0.4))) wrong[q.id] = (q.answer + 1) % 4;
        const fail = await call(`${url}/quiz`, { cookie, method: "POST", body: { answers: wrong } });
        assert.equal(fail.json.passed, false); assert.equal(fail.json.completed, false);
      });
      it("completes on a pass and keeps the best score", async () => {
        const pass = await call(`${url}/quiz`, { cookie, method: "POST", body: { answers } });
        assert.equal(pass.json.score, 100); assert.equal(pass.json.completed, true);
        assert.ok(pass.json.results.every((r: { explain: string }) => r.explain));
        const worse = await call(`${url}/quiz`, { cookie, method: "POST", body: { answers: {} } });
        assert.equal(worse.json.best_score, 100); assert.equal(worse.json.completed, true);
      });
    });
  }

  it("shows the admin each lesson and best quiz score", async () => {
    const admin = await makeAdminCookie();
    const r = await call(`/api/admin/enrollments/${enrollmentId}/progress`, { cookie: admin });
    assert.equal(r.status, 200);
    const rows = r.json as Array<{ slug: string; score: number | null; completed_at: string | null; quiz: boolean }>;
    assert.equal(rows.length, 25);
    for (const l of LESSONS) { const row = rows.find((x) => x.slug === l)!; assert.ok(row.quiz && row.score === 100 && row.completed_at, l); }
    assert.equal((await call(`/api/admin/enrollments/${enrollmentId}/progress`)).status, 401);
    assert.equal((await call(`/api/admin/enrollments/nope/progress`, { cookie: admin })).status, 400);
  });

  it("handles junk and unauthenticated requests", async () => {
    const url = `/api/client/learning/${COURSE}/lessons/${LESSONS[0]}/quiz`;
    assert.equal((await call(url, { cookie, method: "POST", body: { answers: [1, 2] } })).json.score, 0);
    assert.equal((await call(url, { cookie, method: "POST", body: { answers: { count: "1", death: 99 } } })).status, 200);
    assert.equal((await call(url, { cookie, method: "POST", body: "nope" })).status, 400);
    assert.equal((await call(url, { method: "POST" })).status, 401);
    assert.equal((await call(`/api/client/learning/${COURSE}/lessons/suit-of-wands/quiz`, { cookie, method: "POST", body: { answers: {} } })).status, 404);
  });
});
