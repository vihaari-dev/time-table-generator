// File: src/components/InputForm.jsx
import React, { useState } from "react";
import "./InputForm.css"; // make sure this import is added

const InputForm = ({ onGenerate }) => {
  const [sections, setSections] = useState(["CSE-A"]);
  const [subjects, setSubjects] = useState([
    { name: "", credits: 3, type: "theory", teachers: [""], hours: 3 }
  ]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleanedSubjects = subjects.map((s) => {
      let hours = s.credits;
      if (s.type === "lab") {
        hours = s.credits * 2; // labs = credits × 2 hours
      }
      return {
        ...s,
        credits: Number(s.credits),
        hours,
        teachers: s.teachers.filter(Boolean)
      };
    });

    // Send data with lab hours calculated and can be grouped together later in timetable generation
    onGenerate({ sections, subjects: cleanedSubjects });
  };

  const updateSubject = (index, key, value) => {
    const copy = [...subjects];
    if (key === "teachers") {
      copy[index][key] = value.split(",").map((t) => t.trim());
    } else {
      copy[index][key] = value;
    }
    setSubjects(copy);
  };

  return (
    <form onSubmit={handleSubmit} className="input-form">
      <div>
        <label>Sections (comma separated)</label>
        <input
          type="text"
          value={sections.join(", ")}
          onChange={(e) =>
            setSections(e.target.value.split(",").map((s) => s.trim()))
          }
        />
      </div>

      {subjects.map((subject, index) => (
        <div key={index} className="subject-card">
          <h3>Subject {index + 1}</h3>
          <input
            type="text"
            placeholder="Subject Name"
            value={subject.name}
            onChange={(e) => updateSubject(index, "name", e.target.value)}
          />
          <input
            type="number"
            placeholder="Credits"
            value={subject.credits}
            onChange={(e) => updateSubject(index, "credits", e.target.value)}
          />
          <select
            value={subject.type}
            onChange={(e) => updateSubject(index, "type", e.target.value)}
          >
            <option value="theory">Theory</option>
            <option value="lab">Lab</option>
          </select>
          <input
            type="text"
            placeholder="Teachers (comma separated)"
            value={subject.teachers.join(", ")}
            onChange={(e) => updateSubject(index, "teachers", e.target.value)}
          />
        </div>
      ))}

      <div className="button-group">
        <button
          type="button"
          onClick={() =>
            setSubjects([
              ...subjects,
              { name: "", credits: 3, type: "theory", teachers: [""], hours: 3 }
            ])
          }
          className="add-subject"
        >
          Add Subject
        </button>

        <button type="submit" className="generate">
          Generate Timetable
        </button>
      </div>
    </form>
  );
};

export default InputForm;
