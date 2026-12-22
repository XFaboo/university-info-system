// 1 студент, 2 студента, 5 студентов
export const pluralizeStudents = (count) => {
  const lastTwo = count % 100;
  const last = count % 10;
  if (lastTwo >= 11 && lastTwo <= 14) return 'студентов';
  if (last === 1) return 'студент';
  if (last >= 2 && last <= 4) return 'студента';
  return 'студентов';
};

// 2023-09-06 -> 06.09.2023
export const formatDate = (date) => (date ? date.split('-').reverse().join('.') : '—');
