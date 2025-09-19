const express = require("express");
const path = require("path");
const morgan = require("morgan");
const app = express();
const PORT = process.env.PORT || 3000;
// 1) 뷰 엔진 설정
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
// 2) 미들웨어
app.use(morgan("dev")); // 요청 로그
app.use(express.urlencoded({ extended: true })); // HTML form 파싱
app.use(express.json()); // JSON 파싱
app.use(express.static(path.join(__dirname, "public"))); // 정적파일
// 3) 인메모리 데이터 (샘플)
let notes = [
  { id: 1, title: "첫 메모", body: "EJS 연습", createdAt: new Date() },
];
// 유틸: 다음 ID 생성 (호이스팅되는 선언 형태로 정의)
function nextId() {
  return notes.length ? Math.max(...notes.map((n) => n.id)) + 1 : 1;
}
// 4) 라우트
app.get("/", (req, res) => {
  res.render("home", { title: "홈", notesCount: notes.length });
});
app.get("/notes", (req, res) => {
  const q = (req.query.q || "").trim();
  const lower = q.toLowerCase();
  const filtered = q
    ? notes.filter(
        (n) =>
          n.title.toLowerCase().includes(lower) ||
          n.body.toLowerCase().includes(lower)
      )
    : notes;

  // 페이지 나누기
  const rawPage = parseInt(req.query.page, 10);
  const rawLimit = parseInt(req.query.limit, 10);
  const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;
  let limit = Number.isFinite(rawLimit) && rawLimit > 0 ? rawLimit : 5;
  if (limit > 50) limit = 50; // 상한선

  const total = filtered.length;
  const totalPages = Math.max(Math.ceil(total / limit) || 1, 1);
  const currentPage = Math.min(page, totalPages);
  const start = (currentPage - 1) * limit;
  const items = filtered.slice(start, start + limit);

  res.render("notes/index", {
    title: "메모 목록",
    notes: items,
    q,
    page: currentPage,
    limit,
    total,
    totalPages,
    hasPrev: currentPage > 1,
    hasNext: currentPage < totalPages,
  });
});
app.get("/notes/new", (req, res) => {
  res.render("notes/new", { title: "새 메모" });
});
app.post("/notes", (req, res) => {
  const { title, body } = req.body;
  if (!title || !body) {
    return res.status(400).render("notes/new", {
      title: "새 메모",
      error: "제목과 내용을 입력하세요",
    });
  }
  // 유효성 통과 시 메모 추가 후 목록으로 리다이렉트
  notes.push({ id: nextId(), title, body, createdAt: new Date() });
  res.redirect("/notes"); // PRG 패턴
});

app.get("/notes/:id", (req, res, next) => {
  const note = notes.find((n) => n.id === parseInt(req.params.id, 10));
  if (!note) return next(); // 404로
  res.render("notes/show", { title: note.title, note });
});

app.post("/notes/:id/delete", (req, res, next) => {
  const id = parseInt(req.params.id, 10);
  const idx = notes.findIndex((n) => n.id === id);
  if (idx === -1) return next();
  notes.splice(idx, 1);
  res.redirect("/notes");
});

// 편집 폼
app.get("/notes/:id/edit", (req, res, next) => {
  const note = notes.find((n) => n.id === parseInt(req.params.id, 10));
  if (!note) return next();
  res.render("notes/edit", { title: "메모 수정", note });
});

// 편집 제출
app.post("/notes/:id/edit", (req, res, next) => {
  const id = parseInt(req.params.id, 10);
  const idx = notes.findIndex((n) => n.id === id);
  if (idx === -1) return next();
  const { title, body } = req.body;
  if (!title || !body) {
    return res.status(400).render("notes/edit", {
      title: "메모 수정",
      error: "제목과 내용을 입력하세요",
      note: { ...notes[idx], title: title || "", body: body || "" },
    });
  }
  notes[idx] = { ...notes[idx], title, body };
  res.redirect(`/notes/${id}`);
});

// 5) 404 핸들러
app.use((req, res) => {
  res.status(404).render("404", { title: "404 - Not Found" });
});
// 6) 에러 핸들러
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).render("500", { title: "서버 오류", error: err });
});
app.listen(PORT, () => {
  console.log(`Server started: http://localhost:${PORT}`);
});
