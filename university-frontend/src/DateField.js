import React, { useState, useEffect, useRef } from 'react';
import { formatDate, pluralizeStudents } from './format';

const MONTHS = [
  'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
  'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'
];
const WEEKDAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];

// Собирает дату вида 2023-09-06. Месяц считается с нуля: 0 это январь
const toDateString = (year, month, day) =>
  `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

// Поле даты с календарём.
// markedDates: объект вида { '2023-09-06': 2 }, дата и число зачисленных студентов
function DateField({ label, placeholder = 'Выберите дату', value, onChange, markedDates }) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState({ year: 0, month: 0 });
  const fieldRef = useRef(null);

  // Закрываем календарь по клику мимо него и по Escape
  useEffect(() => {
    if (!open) return undefined;
    const handleClick = (e) => {
      if (!fieldRef.current.contains(e.target)) setOpen(false);
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleClick);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClick);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const allDates = Object.keys(markedDates).sort();
  const today = new Date();
  const firstYear = allDates.length ? Number(allDates[0].slice(0, 4)) : today.getFullYear();
  const lastYear = today.getFullYear();
  const years = [];
  for (let year = firstYear; year <= lastYear; year += 1) years.push(year);

  const toggle = () => {
    if (!open) {
      // Показываем выбранную дату, а если её нет, последний месяц с зачислениями
      const start = value || allDates[allDates.length - 1]
        || toDateString(today.getFullYear(), today.getMonth(), 1);
      setView({ year: Number(start.slice(0, 4)), month: Number(start.slice(5, 7)) - 1 });
    }
    setOpen(!open);
  };

  const moveMonth = (step) => {
    setView(prev => {
      const date = new Date(prev.year, prev.month + step, 1);
      return { year: date.getFullYear(), month: date.getMonth() };
    });
  };

  const selectDay = (date) => {
    onChange(date);
    setOpen(false);
  };

  // Сколько пустых клеток до первого числа, если неделя начинается с понедельника
  const emptyCells = (new Date(view.year, view.month, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(view.year, view.month + 1, 0).getDate();

  return (
    <div className="date-field" ref={fieldRef}>
      <div className="date-field-row">
        <button
          type="button"
          className={value ? 'date-button' : 'date-button is-empty'}
          aria-label={`${label}: ${value ? formatDate(value) : 'не выбрана'}`}
          aria-expanded={open}
          onClick={toggle}
        >
          {value ? formatDate(value) : placeholder}
        </button>
        {value && (
          <button
            type="button"
            className="date-clear"
            aria-label={`Очистить: ${label}`}
            onClick={() => onChange('')}
          >
            ×
          </button>
        )}
      </div>

      {open && (
        <div className="calendar">
          <div className="calendar-nav">
            <button
              type="button"
              aria-label="Предыдущий месяц"
              disabled={view.year === firstYear && view.month === 0}
              onClick={() => moveMonth(-1)}
            >
              ‹
            </button>
            <select
              aria-label="Месяц"
              value={view.month}
              onChange={e => setView({ ...view, month: Number(e.target.value) })}
            >
              {MONTHS.map((name, index) => <option key={name} value={index}>{name}</option>)}
            </select>
            <select
              aria-label="Год"
              value={view.year}
              onChange={e => setView({ ...view, year: Number(e.target.value) })}
            >
              {years.map(year => <option key={year} value={year}>{year}</option>)}
            </select>
            <button
              type="button"
              aria-label="Следующий месяц"
              disabled={view.year === lastYear && view.month === 11}
              onClick={() => moveMonth(1)}
            >
              ›
            </button>
          </div>

          <div className="calendar-grid">
            {WEEKDAYS.map(day => <div key={day} className="calendar-weekday">{day}</div>)}
            {Array.from({ length: emptyCells }, (_, index) => <div key={`empty-${index}`} />)}
            {Array.from({ length: daysInMonth }, (_, index) => {
              const date = toDateString(view.year, view.month, index + 1);
              const count = markedDates[date] || 0;
              const hint = count
                ? `${formatDate(date)}: ${count} ${pluralizeStudents(count)}`
                : formatDate(date);
              const classes = ['calendar-day'];
              if (count) classes.push('is-marked');
              if (date === value) classes.push('is-selected');
              return (
                <button
                  key={date}
                  type="button"
                  className={classes.join(' ')}
                  title={hint}
                  aria-label={hint}
                  aria-pressed={date === value}
                  onClick={() => selectDay(date)}
                >
                  {index + 1}
                </button>
              );
            })}
          </div>

          <p className="calendar-legend">В этот день зачисляли студентов</p>
        </div>
      )}
    </div>
  );
}

export default DateField;
