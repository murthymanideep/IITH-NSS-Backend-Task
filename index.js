import express from "express";
import pkg from "pg";
import cors from "cors";
import dotenv from "dotenv";
dotenv.config();

const { Pool }=pkg;

const app=express();
const port=process.env.PORT || 3000;

const pool=new Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT,
});


pool.connect((err,client,release)=>{
  if(err){
    return console.error("Error connecting to DB:", err.stack);
  }
  console.log("Connected to PostgreSQL");
  release();
});


app.use(cors());
app.use(express.json());

app.get("/",(req, res)=>{
  res.send("NSS Backend API Running");
});


app.get("/student/:roll",async(req,res)=>{
  const {roll}=req.params;

  try{
    const result=await pool.query(
      `
      SELECT s.roll_number, s.name, e.event_name, e.event_category, p.hours
      FROM students s
      JOIN participation p ON s.roll_number = p.roll_number
      JOIN events e ON e.event_id = p.event_id
      WHERE s.roll_number = $1
      `,
      [roll]
    );

    if(result.rows.length===0){
      return res.status(404).json({ message: "Student not found" });
    }

    const student={
      roll_number: result.rows[0].roll_number,
      name: result.rows[0].name,
      events: result.rows.map((row)=>({
        event_name: row.event_name,
        category: row.event_category,
        hours: row.hours,
      })),
    };
    res.json(student);

  } 
  catch (err){
    console.error("Query Error:", err);
    res.status(500).json({ error: err.message });
  }
});

app.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
});