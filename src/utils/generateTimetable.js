// File: src/utils/generateTimetable.js
export function generateTimetable({ sections, subjects }) {
  // Normalize sections
  if (!sections) sections = [];
  if (typeof sections === "string") {
    sections = sections.split(",").map(s => s.trim()).filter(Boolean);
  }

  const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const periodsPerDay = 6; // P1..P6 (Lunch is visual between P3 and P4)

  // Normalize subjects and compute weekly hours
  const subjectsWithHours = (subjects || []).map(s => ({
    ...s,
    credits: Number(s.credits) || 0,
    weeklyHours: s.type === "lab" ? (Number(s.credits) * 2) : Number(s.credits)
  }));

  // Initialize empty timetable: timetable[section][day]['P1'..'P6'] = null
  const timetable = {};
  sections.forEach(section => {
    timetable[section] = {};
    days.forEach(day => {
      timetable[section][day] = {};
      for (let i = 1; i <= periodsPerDay; i++) {
        timetable[section][day][`P${i}`] = null;
      }
    });
  });

  // helper: check whether a teacher is free at given day & period (across ALL sections)
  const isTeacherFreeAt = (teacher, day, periodLabel) => {
    if (!teacher) return true;
    for (const sec of Object.keys(timetable)) {
      const entry = timetable[sec][day]?.[periodLabel];
      if (entry && entry.teacher === teacher) return false;
    }
    return true;
  };

  // helper: check teacher free for multiple periodLabels (for lab blocks)
  const isTeacherFreeForBlock = (teacher, day, periodLabels) => {
    return periodLabels.every(pl => isTeacherFreeAt(teacher, day, pl));
  };

  // Helper to shuffle an array (in-place copy)
  const shuffled = arr => [...arr].sort(() => Math.random() - 0.5);

  // Prepare theory teacher assignment baseline (round-robin per section)
  const theoryTeacherAssignments = {};
  for (const subj of subjectsWithHours.filter(s => s.type === "theory")) {
    theoryTeacherAssignments[subj.name] = {};
    let ti = 0;
    const sectionsOrder = shuffled(sections);
    for (const section of sectionsOrder) {
      const teachers = subj.teachers && subj.teachers.length ? subj.teachers : ["TBD"];
      theoryTeacherAssignments[subj.name][section] = teachers[ti % teachers.length];
      ti++;
    }
  }

  // Candidate block patterns (do NOT cross lunch boundary)
  const blockPatterns = {
    3: [[0,1,2], [3,4,5]],               // morning or afternoon 3-hour block
    2: [[0,1],[1,2], [3,4],[4,5]],      // 2-hour contiguous blocks within halves
    1: [[0],[1],[2],[3],[4],[5]]        // single period
  };

  // function to convert slot indices to period labels ["P1","P2"...]
  const toLabels = slots => slots.map(si => `P${si+1}`);

  // MAIN: schedule labs first
  const labs = subjectsWithHours.filter(s => s.type === "lab");
  // Sort labs descending by weeklyHours so big labs placed earlier (helps fit)
  const labsSorted = [...labs].sort((a,b) => b.weeklyHours - a.weeklyHours);

  for (const section of sections) {
    // Track days that already have a lab for this section (enforce at most 1 lab/day)
    const dayHasLab = new Set();

    // Shuffle days order per section to randomize placement
    const daysOrder = shuffled(days);

    for (const lab of labsSorted) {
      let hoursLeft = lab.weeklyHours;
      // Try to place hoursLeft in contiguous blocks (prefer 3, then 2 then 1),
      // but choose block sizes based on hoursLeft to avoid impossible leftovers.
      let attempts = 0;
      // Loop until placed or we've attempted many times
      while (hoursLeft > 0 && attempts < days.length * 10) {
        attempts++;
        // choose block size intelligently to avoid leftover 1 where possible
        const chooseBlock = (hl) => {
          if (hl >= 3 && hl % 3 !== 1) return 3;
          if (hl >= 2) return 2;
          return 1;
        };
        const blockSize = chooseBlock(hoursLeft);
        // Build candidate list of { day, slots } in random order,
        // but respecting we shouldn't place more than 1 lab per day per section.
        const candidates = [];
        const daysShuffled = shuffled(days);
        for (const day of daysShuffled) {
          if (dayHasLab.has(day)) continue; // skip days already containing a lab for this section
          for (const pattern of blockPatterns[blockSize]) {
            candidates.push({ day, slots: pattern });
          }
        }
        // Shuffle candidates to randomize position
        const candShuffled = shuffled(candidates);

        let placedThisRound = false;
        for (const cand of candShuffled) {
          const periodLabels = toLabels(cand.slots);
          // check these slots are free in this section
          const areAllFreeInSection = periodLabels.every(pl => !timetable[section][cand.day][pl]);
          if (!areAllFreeInSection) continue;

          // find a teacher for this lab who is free for the entire block
          const possibleTeachers = (lab.teachers && lab.teachers.length) ? [...lab.teachers] : ["TBD"];
          let selectedTeacher = null;
          for (const t of possibleTeachers) {
            if (isTeacherFreeForBlock(t, cand.day, periodLabels)) {
              selectedTeacher = t;
              break;
            }
          }
          // If no teacher free for entire block, skip this candidate
          if (!selectedTeacher) continue;

          // Place the block
          for (const pl of periodLabels) {
            timetable[section][cand.day][pl] = {
              subject: lab.name,
              teacher: selectedTeacher,
              type: "lab"
            };
          }
          dayHasLab.add(cand.day);
          hoursLeft -= periodLabels.length;
          placedThisRound = true;
          break; // placed this block, re-evaluate hoursLeft
        }

        // If we could not place a block of chosen size, try smaller size next iteration:
        if (!placedThisRound) {
          // If blockSize was 3, next try 2, then 1. If blockSize was 2, try 1.
          if (blockSize === 3) {
            // try 2-hour blocks quickly (we loop again)
            // to do that we decrement hoursLeft choose logic will change next loop
            // just continue (attempt counter prevents infinite loops)
          } else if (blockSize === 2) {
            // next try 1-hour blocks
          } else {
            // cannot place even 1-hour block -> break to avoid infinite loop
            break;
          }
        }
      } // end while hoursLeft
      if (hoursLeft > 0) {
        // couldn't place all hours for this lab for this section
        // leave partially scheduled and continue; caller can examine logs if needed
        // optionally console.log for debugging
        // console.warn(`Could not fully schedule lab ${lab.name} for ${section}. hoursLeft=${hoursLeft}`);
      }
    } // end labsSorted loop
  } // end section loop

  // THEN schedule THEORY subjects into remaining slots
  const theories = subjectsWithHours.filter(s => s.type === "theory");
  // Shuffle theory order to avoid repeating patterns
  const theoriesShuffled = shuffled(theories);

  for (const section of sections) {
    // build list of all empty slots for this section (randomized)
    const allEmptySlots = [];
    for (const day of days) {
      for (let p = 1; p <= periodsPerDay; p++) {
        const pl = `P${p}`;
        if (!timetable[section][day][pl]) {
          allEmptySlots.push({ day, period: pl });
        }
      }
    }
    // shuffle slots to place subject hours randomly
    let emptySlotsShuffled = shuffled(allEmptySlots);

    for (const subj of theoriesShuffled) {
      let hoursLeft = subj.weeklyHours;
      // ensure baseline teacher for this subject/section (round-robin previously computed)
      const baseTeacher = (theoryTeacherAssignments[subj.name] && theoryTeacherAssignments[subj.name][section]) || (subj.teachers && subj.teachers[0]) || "TBD";

      // try to place hoursLeft into empty slots
      let idx = 0;
      while (hoursLeft > 0 && idx < emptySlotsShuffled.length) {
        const { day, period } = emptySlotsShuffled[idx++];
        // ensure same subject not already assigned that day for this section
        const alreadyAssignedToday = Object.values(timetable[section][day]).some(e => e?.subject === subj.name);
        if (alreadyAssignedToday) continue;

        // ensure teacher availability for this period; prefer baseTeacher, else try other teachers
        let chosenTeacher = null;
        if (isTeacherFreeAt(baseTeacher, day, period)) {
          chosenTeacher = baseTeacher;
        } else if (subj.teachers && subj.teachers.length) {
          for (const t of subj.teachers) {
            if (isTeacherFreeAt(t, day, period)) {
              chosenTeacher = t;
              break;
            }
          }
        }
        if (!chosenTeacher) continue; // no teacher available at this slot; try next slot

        // place the theory class
        timetable[section][day][period] = {
          subject: subj.name,
          teacher: chosenTeacher,
          type: "theory"
        };
        hoursLeft--;
      }

      if (hoursLeft > 0) {
        // couldn't fully schedule this subject for this section; leave as is
        // console.warn(`Could not fully schedule theory ${subj.name} for ${section}. hoursLeft=${hoursLeft}`);
      }

      // refresh emptySlotsShuffled to reflect placements
      const freshEmpty = [];
      for (const day of days) {
        for (let p = 1; p <= periodsPerDay; p++) {
          const pl = `P${p}`;
          if (!timetable[section][day][pl]) freshEmpty.push({ day, period: pl });
        }
      }
      emptySlotsShuffled = shuffled(freshEmpty);
    } // end theories loop
  } // end sections loop

  return timetable;
}
