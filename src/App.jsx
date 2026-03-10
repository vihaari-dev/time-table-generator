import React, { useState } from "react";
import InputForm from "./components/InputForm";
import TimetableView from "./components/TimetableView";
import { generateTimetable } from "./utils/generateTimetable";

function App() {
  const [config, setConfig] = useState(null);
  const [timetable, setTimetable] = useState(null);

  const handleGenerate = (inputData) => {
    setConfig(inputData);
    const result = generateTimetable(inputData);
    setTimetable(result);
  };

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-4">Academic Timetable Generator</h1>
      <InputForm onGenerate={handleGenerate} />
      {timetable && (
        <div className="mt-6">
          {Object.entries(timetable).map(([section, schedule]) => (
            <TimetableView key={section} section={section} schedule={schedule} />
          ))}
        </div>
      )}
    </div>
  );
}

export default App;