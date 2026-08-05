const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const XLSX = require('xlsx');
const fs = require('fs');
const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

const db = new sqlite3.Database('./trma.db');
db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS user_questionnaire (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    create_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    open1 TEXT, open2 TEXT, open3 TEXT,
    score_json TEXT
  )`);
  db.run(`CREATE TABLE IF NOT EXISTS answer (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    form_id INTEGER,
    q1 TINYINT,q2 TINYINT,q3 TINYINT,q4 TINYINT,q5 TINYINT,
    q6 TINYINT,q7 TINYINT,q8 TINYINT,q9 TINYINT,q10 TINYINT,
    q11 TINYINT,q12 TINYINT,q13 TINYINT,q14 TINYINT,q15 TINYINT,
    q16 TINYINT,q17 TINYINT,q18 TINYINT,q19 TINYINT,q20 TINYINT,
    q21 TINYINT,q22 TINYINT,q23 TINYINT,q24 TINYINT,q25 TINYINT,
    q26 TINYINT,q27 TINYINT,q28 TINYINT,q29 TINYINT,q30 TINYINT,
    q31 TINYINT,q32 TINYINT,q33 TINYINT,q34 TINYINT,q35 TINYINT,
    q36 TINYINT,q37 TINYINT,q38 TINYINT,q39 TINYINT,q40 TINYINT,
    q41 TINYINT,q42 TINYINT,q43 TINYINT,q44 TINYINT,q45 TINYINT,
    q46 TINYINT,q47 TINYINT,q48 TINYINT,q49 TINYINT,q50 TINYINT,
    q51 TINYINT,q52 TINYINT,q53 TINYINT,q54 TINYINT,q55 TINYINT
  )`);
});

const dimMap = {
  "A1旧故事依附": [1,2,3,4,5],
  "A2现实依赖": [6,7,8,9,10],
  "B1自我概念": [11,12,13,14,15],
  "B2SP认知": [16,17,18,19,20],
  "B3关系信念": [21,22,23,24,25],
  "C1情绪稳定": [26,27,28,29,30],
  "C2控制需求": [31,32,33,34,35],
  "D1自我调节": [36,37,38,39,40],
  "E1验证行为": [41,42,43,44,45],
  "E2行动一致性": [46,47,48,49,50],
  "F1身份一致性": [51,52,53,54,55]
};

app.post('/api/submit', (req, res) => {
  const { answers, open1, open2, open3 } = req.body;
  let scoreData = {};
  for (let dim in dimMap) {
    const qs = dimMap[dim];
    let sum = 0;
    qs.forEach(n => sum += answers[`q${n}`]);
    scoreData[dim] = Number((sum / 5).toFixed(1));
  }
  const scoreJson = JSON.stringify(scoreData);
  db.run(`INSERT INTO user_questionnaire (open1,open2,open3,score_json) VALUES (?,?,?,?)`,
    [open1, open2, open3, scoreJson],
    function (err) {
      if (err) return res.json({ code: 500, msg: '提交失败' });
      const fid = this.lastID;
      const qList = Array.from({length:55}, (_,i)=>`q${i+1}`);
      const vals = qList.map(k=>answers[k]);
      db.run(`INSERT INTO answer (form_id,${qList.join(',')}) VALUES (?,${qList.map(()=>'?').join(',')})`,
        [fid, ...vals], err=>{
          if(err) return res.json({code:500,msg:'答题保存失败'});
          res.json({code:200,formId:fid,score:scoreData});
        })
    }
  )
});

app.get('/api/get/:id', (req, res) => {
  const id = req.params.id;
  db.all(`SELECT * FROM user_questionnaire WHERE id=?`, [id], (err, qMain)=>{
    if(err || qMain.length===0) return res.json({code:404});
    db.all(`SELECT * FROM answer WHERE form_id=?`, [id], (err, qAns)=>{
      res.json({code:200,main:qMain[0],ans:qAns[0]});
    })
  })
});

app.get('/api/all', (req,res)=>{
  db.all(`SELECT * FROM user_questionnaire ORDER BY id DESC`, (err,list)=>{
    res.json({code:200,list});
  })
});

app.get('/api/export', (req,res)=>{
  db.all(`
    SELECT q.id, q.create_time, q.open1, q.open2, q.open3, q.score_json, a.*
    FROM user_questionnaire q
    LEFT JOIN answer a ON q.id = a.form_id
    ORDER BY q.id DESC
  `, (err, data)=>{
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(data);
    XLSX.utils.book_append_sheet(wb, ws, "问卷数据");
    const buf = XLSX.write(wb, {type:'buffer'});
    res.setHeader('Content-Type','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.end(buf);
  })
});

app.listen(PORT, ()=>{
  console.log(`API服务运行端口：${PORT}`);
});
