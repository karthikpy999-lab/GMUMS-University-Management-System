export const mergeAttendance = (serverMarks = {}, draftEdits = {}) => ({
  ...serverMarks,
  ...draftEdits,
});

export const toggleAttendanceEdit = (serverMarks = {}, draftEdits = {}, studentId, status) => {
  const id = String(studentId);
  const next = { ...draftEdits };
  if (String(serverMarks[id] || '') === status) {
    delete next[id];
  } else {
    next[id] = status;
  }
  return next;
};

export const removeSavedEdits = (draftEdits = {}, savedStudentIds = []) => {
  const next = { ...draftEdits };
  savedStudentIds.forEach((studentId) => {
    delete next[String(studentId)];
  });
  return next;
};

export const hasUnsavedEdits = (draftEdits = {}) => Object.keys(draftEdits).length > 0;
