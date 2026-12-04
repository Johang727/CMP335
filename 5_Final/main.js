#!/usr/bin/node

const express = require("express");
const Joi = require("joi");
const cors = require("cors");
const app = express();
const mysql = require("mysql2");

/* DATABASE SETUP */
/* -------------- */


// Create the Database
let con = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "cmp",
});

con.connect(function(err) {
  if (err) throw err;
  con.query("CREATE DATABASE IF NOT EXISTS college_reg", function (err, result) {
    if (err) throw err;
  });
  con.query("USE college_reg"), function (err) { if (err) throw err;};
});

/* Tables 

Student Table Format:
ID (auto) | Last Name* | First Name* | Email Address
Faculty Table Format:
ID (auto) | Last Name* | First Name* | Email Address
Course Table Format:
ID (auto) | Course Number* | Course Name | Faculty ID* | Enrollment Limit

*/


// Student Table
con.connect(function(err) {
  if (err) throw err;

  const sql = "CREATE TABLE IF NOT EXISTS students (id INT AUTO_INCREMENT PRIMARY KEY, lastname VARCHAR(255), firstname VARCHAR(255), emailaddr VARCHAR(255))";
  con.query(sql, function (err, result) {
    if (err) throw err;
  });
});

// Faculty Table
con.connect(function(err) {
  if (err) throw err;

  const sql = "CREATE TABLE IF NOT EXISTS faculty (id INT AUTO_INCREMENT PRIMARY KEY, lastname VARCHAR(255), firstname VARCHAR(255), emailaddr VARCHAR(255))";
  con.query(sql, function (err, result) {
    if (err) throw err;
  });
});

// Courses Table
con.connect(function(err) {
  if (err) throw err;

  const sql = "CREATE TABLE IF NOT EXISTS courses (id INT AUTO_INCREMENT PRIMARY KEY, coursenum VARCHAR(255), coursename VARCHAR(255), facultyid INT, enrolllimit INT)";
  con.query(sql, function (err, result) {
    if (err) throw err;
  });
});



/* APPLICATION FUNCTIONS */
/* --------------------- */

// allow JSON and CORS 
app.use(express.json());
app.use(cors());

// Validation for Students JOI Side
function validate_student(student) {
  const schema = Joi.object({
    lastname: Joi.string().required(),
    firstname: Joi.string().required(),
    emailaddr: Joi.string().email().allow("", null).optional() 
  }); 
  const result = schema.validate(student, { abortEarly: false });
  return result;
}

// Validation for faculty JOI Side
function validate_faculty(faculty) {
  const schema = Joi.object({
    lastname: Joi.string().required(),
    firstname: Joi.string().required(),
    facultyid: Joi.string().email().allow("", null).optional() 
  }); 
  const result = schema.validate(faculty, { abortEarly: false });
  return result;
}

// Validation for faculty JOI Side
async function validate_course(course) {
  const schema = Joi.object({
    coursenum: Joi.string().required(),
    coursename: Joi.string().allow("", null).optional(),
    facultyid: Joi.number().required(),
    enrolllimit: Joi.number().allow("", 0).optional()
  });

  const result = schema.validate(course, { abortEarly: false });
  if (result.error) return result;

  const [rows] = await con.promise().query(
    "SELECT id FROM faculty WHERE id = ?",
    [course.facultyid]
  );

  if (rows.length === 0) {
    return {
      error: { details: [{ message: `Faculty with ID ${course.facultyid} does not exist.` }] }
    };
  }

  return result;
}

/* STUDENT ENDPOINTS */
/* ------------------ */

/* Returns all students */
app.get("/api/students", (req, res) => {
  con.connect(function(err) {
    if (err) throw err;
    con.query("SELECT * FROM students", function (err, result, fields) {
      if (err) throw err;
      res.send(result);
    });
  });
});

/* Returns specific student from :id */
app.get("/api/students/:id", (req, res) => {
  // check if exists
  con.connect(function(err) {
    if (err) throw err;
    const id = req.params.id;
    const sql = "SELECT * FROM students WHERE id = ?"
    con.query(sql, [id], function (err, result, fields) {
      if (err) res.status(404).send("The student with the given ID was not found.");

      if (JSON.stringify(result) == "[]") {
        res.status(404).send("The student with the given ID was not found.")
      } else {res.send(result);}
    });
  });
});

/* Adds a student, calling validate_student to verifiy before adding */
app.post("/api/students", (req, res) => {
  // check if valid
  const { error } = validate_student(req.body);

  if (error) {
    res.status(400).send(error.details[0].message);
    return;
  }
  const lastname = req.body.lastname;
  const firstname = req.body.firstname;
  const emailaddr = req.body.emailaddr;


  con.connect(function(err) {
    if (err) throw err;
    console.log("Connected!");
    con.query("INSERT INTO students (lastname, firstname, emailaddr) VALUES (?, ?, ?)", [lastname, firstname, emailaddr], function (err, result) {
      if (err) throw err;
      res.send(`${result.insertId}`);
    });
  });

});

app.put("/api/students/:id", (req, res) => {

  const { error } = validate_student(req.body);

  if (error) {
    res.status(400).send(error.details[0].message);
    return;
  }

  const id = req.params.id;

  const lastname = req.body.lastname;
  const firstname = req.body.firstname;
  const emailaddr = req.body.emailaddr;

  con.connect(function(err) {
    if (err) throw err;
    con.query("UPDATE students SET lastname = ?, firstname = ?, emailaddr = ? WHERE id = ?", [lastname, firstname, emailaddr, id], function (err, result) {
      if (err) throw err;
        if (result.affectedRows != 0){
          res.send(`${id}`)
        } else {
          res.send(`Student with ID ${id} does not exist.`)
        }
    });
  });
});

app.delete("/api/students/:id", (req, res) => {

  const id = req.params.id;

  con.connect(function(err) {
    if (err) throw err;
    con.query("DELETE FROM students WHERE id = ?", [id], function (err, result) {
      if (err) throw err;
      if (result.affectedRows != 0){
        res.send(`Student ${id} removed.`)
      } else {
        res.send(`Student with ID ${id} does not exist.`)
      }
    });
  });
});


/* FACULTY ENDPOINTS */
/* ------------------ */

/* Returns all faculty */
app.get("/api/faculty", (req, res) => {
  con.connect(function(err) {
    if (err) throw err;
    con.query("SELECT * FROM faculty", function (err, result, fields) {
      if (err) throw err;
      res.send(result);
    });
  });
});

/* Returns specific student from :id */
app.get("/api/faculty/:id", (req, res) => {
  // check if exists
  con.connect(function(err) {
    if (err) throw err;
    const id = req.params.id;
    const sql = "SELECT * FROM faculty WHERE id = ?"
    con.query(sql, [id], function (err, result, fields) {
      if (err) res.status(404).send("The faculty member with the given ID was not found.");

      if (JSON.stringify(result) == "[]") {
        res.status(404).send("The faculty member with the given ID was not found.")
      } else {res.send(result);}
    });
  });
});

/* Adds a faculty, calling validate_faculty to verifiy before adding */
app.post("/api/faculty", (req, res) => {
  // check if valid
  const { error } = validate_faculty(req.body);

  if (error) {
    res.status(400).send(error.details[0].message);
    return;
  }
  const lastname = req.body.lastname;
  const firstname = req.body.firstname;
  const emailaddr = req.body.emailaddr;


  con.connect(function(err) {
    if (err) throw err;
    console.log("Connected!");
    con.query("INSERT INTO faculty (lastname, firstname, emailaddr) VALUES (?, ?, ?)", [lastname, firstname, emailaddr], function (err, result) {
      if (err) throw err;
      res.send(`${result.insertId}`);
    });
  });



});

app.put("/api/faculty/:id", (req, res) => {

  const { error } = validate_faculty(req.body);

  if (error) {
    res.status(400).send(error.details[0].message);
    return;
  }

  const id = req.params.id;

  const lastname = req.body.lastname;
  const firstname = req.body.firstname;
  const emailaddr = req.body.emailaddr;

  con.connect(function(err) {
    if (err) throw err;
    con.query("UPDATE faculty SET lastname = ?, firstname = ?, emailaddr = ? WHERE id = ?", [lastname, firstname, emailaddr, id], function (err, result) {
      if (err) throw err;
        if (result.affectedRows != 0){
          res.send(`${id}`)
        } else {
          res.send(`Faculty member with ID ${id} does not exist.`)
        }
    });
  });
});

app.delete("/api/faculty/:id", (req, res) => {

  const id = req.params.id;

  con.connect(function(err) {
    if (err) throw err;
    con.query("DELETE FROM faculty WHERE id = ?", [id], function (err, result) {
      if (err) throw err;
      if (result.affectedRows != 0){
        res.send(`Faculty member ${id} removed.`)
      } else {
        res.send(`Faculty member with ID ${id} does not exist.`)
      }
    });
  });
});

/* Course Table */

/* Returns all courses */
app.get("/api/courses", (req, res) => {
  con.connect(function(err) {
    if (err) throw err;
    con.query("SELECT * FROM courses", function (err, result, fields) {
      if (err) throw err;
      res.send(result);
    });
  });
});

/* Returns specific course from :id */
app.get("/api/courses/:id", (req, res) => {
  // check if exists
  con.connect(function(err) {
    if (err) throw err;
    const id = req.params.id;
    const sql = "SELECT * FROM courses WHERE id = ?"
    con.query(sql, [id], function (err, result, fields) {
      if (err) res.status(404).send("The course with the given ID was not found.");

      if (JSON.stringify(result) == "[]") {
        res.status(404).send("The course with the given ID was not found.")
      } else {res.send(result);}
    });
  });
});

/* Adds a course, calling validate_course to verifiy before adding */
app.post("/api/courses", async (req, res) => {
  // check if valid
  const { error } = await validate_course(req.body);

  console.log(error ?? "No error");

  if (error) {
    res.status(400).send(error.details[0].message);
    return;
  }

  const coursenum = req.body.coursenum;
  const coursename = req.body.coursename;
  const facultyid = req.body.facultyid;
  const enrolllimit = req.body.enrolllimit;


  con.connect(function(err) {
    if (err) throw err;
    console.log("Connected!");
    con.query("INSERT INTO courses (coursenum, coursename, facultyid, enrolllimit) VALUES (?, ?, ?, ?)", [coursenum, coursename, facultyid, enrolllimit], function (err, result) {
      if (err) throw err;
      res.send(`${result.insertId}`);
    });
  });



});

app.put("/api/courses/:id", async (req, res) => {

  const { error } = await validate_course(req.body);

  if (error) {
    res.status(400).send(error.details[0].message);
    return;
  }

  const id = req.params.id;

  const coursenum = req.body.coursenum;
  const coursename = req.body.coursename;
  const facultyid = req.body.facultyid;
  const enrolllimit = req.body.enrolllimit;


  con.connect(function(err) {
    if (err) throw err;
    con.query("UPDATE courses SET coursenum = ?, coursename = ?, facultyid = ?, enrolllimit = ?, WHERE id = ?", [coursenum, coursename, facultyid, enrolllimit, id], function (err, result) {
      if (err) throw err;
        if (result.affectedRows != 0){
          res.send(`${id}`)
        } else {
          res.send(`Course with ID ${id} does not exist.`)
        }
    });
  });
});

app.delete("/api/courses/:id", (req, res) => {

  const id = req.params.id;

  con.connect(function(err) {
    if (err) throw err;
    con.query("DELETE FROM courses WHERE id = ?", [id], function (err, result) {
      if (err) throw err;
      if (result.affectedRows != 0){
        res.send(`Course with ID ${id} removed.`)
      } else {
        res.send(`Course with ID ${id} does not exist.`)
      }
    });
  });
});



const port = process.env.PORT || 3002; // listens on 3002 because 3000 was causing conflicts with VSC
app.listen(port, () => console.log(`Listening on port ${port}....`));
