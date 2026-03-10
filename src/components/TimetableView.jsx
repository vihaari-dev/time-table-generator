// File: src/components/TimetableView.jsx
import React from "react";
import "./TimetableView.css";

const TimetableView = ({ section, schedule }) => {
  const days = Object.keys(schedule);
  const periodLabelsBeforeLunch = ["P1", "P2", "P3"];
  const periodLabelsAfterLunch = ["P4", "P5", "P6"];

  return (
    <div className="section-card">
      <div className="section-title">
        {section}
        <span className="button-placeholder">Class Schedule</span>
      </div>
      <table className="timetable-table">
        <thead>
          <tr>
            <th>Day</th>
            {periodLabelsBeforeLunch.map((period) => (
              <th key={period}>{period}</th>
            ))}
            <th className="lunch">🍽 Lunch</th>
            {periodLabelsAfterLunch.map((period) => (
              <th key={period}>{period}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {days.map((day) => (
            <tr key={day}>
              <td>{day}</td>
              {periodLabelsBeforeLunch.map((p) => {
                const slot = schedule[day][p];
                return (
                  <td key={p}>
                    {slot ? (
                      <>
                        <div className="subject">{slot.subject}</div>
                        <div className="teacher">👤 {slot.teacher}</div>
                      </>
                    ) : (
                      "--"
                    )}
                  </td>
                );
              })}
              <td className="lunch">Lunch</td>
              {periodLabelsAfterLunch.map((p) => {
                const slot = schedule[day][p];
                return (
                  <td key={p}>
                    {slot ? (
                      <>
                        <div className="subject">{slot.subject}</div>
                        <div className="teacher">👤 {slot.teacher}</div>
                      </>
                    ) : (
                      "--"
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default TimetableView;
