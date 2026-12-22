import React, { useState, useEffect } from 'react';
import axios from 'axios';
import DateField from './DateField';
import { formatDate, pluralizeStudents } from './format';
import './App.css';

const API_URL = 'http://localhost:8000/api';

// Пустые фильтры: с них начинаем и к ним возвращаемся при сбросе
const EMPTY_FILTERS = {
  enrollment_date: '',
  current_departments: [],
  current_programs: [],
  courses: [],
  citizenship: '',
  education_types: [],
  admission_bases: [],
  start_date: '',
  end_date: '',
  statuses: [],
  expulsion_reasons: []
};

const COURSES = [1, 2, 3, 4, 5, 6].map(course => ({ value: String(course), label: String(course) }));

const EDUCATION_TYPES = [
  { value: 'budget', label: 'Бюджет' },
  { value: 'contract', label: 'Контракт' }
];

const ADMISSION_BASES = [
  { value: 'general', label: 'Общий конкурс' },
  { value: 'target', label: 'Целевое' },
  { value: 'quota', label: 'Квота' }
];

const STATUSES = [
  { value: 'active', label: 'Обучается' },
  { value: 'academic', label: 'В академе' },
  { value: 'graduated', label: 'Выпускник' },
  { value: 'expelled', label: 'Отчислен' }
];

const EXPULSION_REASONS = [
  { value: 'own_desire', label: 'По собственному желанию' },
  { value: 'transfer', label: 'По переводу' },
  { value: 'academic_failure', label: 'За неуспеваемость' }
];

// Если ответа нет совсем, значит, бэкенд не запущен или недоступен
const getErrorText = (err, text) =>
  err.response ? text : 'Нет связи с сервером. Проверьте, что бэкенд запущен, и обновите страницу.';

// Группа галочек. inline = true выводит их в строку
function CheckboxGroup({ title, name, options, selected, onChange, inline = false }) {
  return (
    <fieldset className="filter-group">
      <legend>{title}</legend>
      <div className={inline ? 'options options-inline' : 'options'}>
        {options.map(option => (
          <label key={option.value} className="option">
            <input
              type="checkbox"
              name={name}
              value={option.value}
              checked={selected.includes(option.value)}
              onChange={onChange}
            />
            <span>{option.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function App() {
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [students, setStudents] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [programs, setPrograms] = useState([]);
  const [citizenships, setCitizenships] = useState([]);
  const [enrollmentDates, setEnrollmentDates] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Загрузка кафедр, стран и дат зачисления при открытии страницы
  useEffect(() => {
    const loadLists = async () => {
      try {
        const [departmentsResponse, citizenshipsResponse, datesResponse] = await Promise.all([
          axios.get(`${API_URL}/departments/`),
          axios.get(`${API_URL}/citizenships/`),
          axios.get(`${API_URL}/enrollment-dates/`)
        ]);
        setDepartments(departmentsResponse.data);
        setCitizenships(citizenshipsResponse.data);
        setEnrollmentDates(datesResponse.data);
      } catch (err) {
        setError(getErrorText(err, 'Ошибка загрузки списков для фильтров'));
      }
    };
    loadLists();
  }, []);

  // Загрузка направлений при изменении выбранных кафедр
  useEffect(() => {
    // Если кафедры сменились раньше, чем пришёл ответ, старый ответ не нужен
    let outdated = false;

    const loadPrograms = async () => {
      let available = [];
      if (filters.current_departments.length > 0) {
        try {
          const response = await axios.get(`${API_URL}/programs/`, {
            params: { department_id: filters.current_departments.join(',') }
          });
          available = response.data.filter(program => program.name && program.name.trim() !== '');
        } catch (err) {
          if (!outdated) setError(getErrorText(err, 'Ошибка загрузки направлений'));
          return;
        }
      }
      if (outdated) return;

      setPrograms(available);
      // Убираем выбранные направления, которых больше нет на экране
      const availableIds = available.map(program => String(program.id));
      setFilters(prev => {
        const kept = prev.current_programs.filter(id => availableIds.includes(id));
        return kept.length === prev.current_programs.length ? prev : { ...prev, current_programs: kept };
      });
    };
    loadPrograms();

    return () => { outdated = true; };
  }, [filters.current_departments]);

  // Загрузка студентов при открытии страницы и при каждом изменении фильтров
  useEffect(() => {
    let outdated = false;

    const loadStudents = async () => {
      setLoading(true);
      try {
        // Массивы превращаем в строки через запятую, пустые фильтры не отправляем
        const params = {};
        Object.entries(filters).forEach(([key, value]) => {
          const text = Array.isArray(value) ? value.join(',') : value;
          if (text !== '') params[key] = text;
        });

        const response = await axios.get(`${API_URL}/students/`, { params });
        if (outdated) return;
        setStudents(response.data);
        setError('');
      } catch (err) {
        if (outdated) return;
        setStudents([]);
        setError(getErrorText(err, 'Не удалось загрузить студентов'));
      }
      setLoading(false);
    };
    loadStudents();

    return () => { outdated = true; };
  }, [filters]);

  const handleFilterChange = (e) => {
    const { name, value, type, checked } = e.target;

    if (type === 'checkbox') {
      setFilters(prev => {
        const newValues = checked
          ? [...prev[name], value]
          : prev[name].filter(v => v !== value);
        return { ...prev, [name]: newValues };
      });
    } else {
      setFilters(prev => ({ ...prev, [name]: value }));
    }
  };

  const handleDateChange = (name, value) => {
    setFilters(prev => ({ ...prev, [name]: value }));
  };

  const resetFilters = () => setFilters(EMPTY_FILTERS);

  return (
    <div className="page">
      <header className="page-header">
        <h1>Информационная система университета</h1>
      </header>

      <main className="layout">
        <aside className="filters" aria-label="Фильтры">
          <div className="filters-body">
            <CheckboxGroup
              title="Кафедра"
              name="current_departments"
              options={departments.map(dept => ({ value: String(dept.id), label: dept.name }))}
              selected={filters.current_departments}
              onChange={handleFilterChange}
            />

            {programs.length > 0 && (
              <CheckboxGroup
                title="Направление"
                name="current_programs"
                options={programs.map(prog => ({ value: String(prog.id), label: prog.name }))}
                selected={filters.current_programs}
                onChange={handleFilterChange}
              />
            )}

            <CheckboxGroup
              title="Статус"
              name="statuses"
              options={STATUSES}
              selected={filters.statuses}
              onChange={handleFilterChange}
            />

            <CheckboxGroup
              title="Курс"
              name="courses"
              options={COURSES}
              selected={filters.courses}
              onChange={handleFilterChange}
              inline
            />

            <div className="filter-group">
              <label className="field-label" htmlFor="citizenship">Гражданство</label>
              <select
                id="citizenship"
                name="citizenship"
                value={filters.citizenship}
                onChange={handleFilterChange}
              >
                <option value="">Любое</option>
                {citizenships.map(country => (
                  <option key={country} value={country}>{country}</option>
                ))}
              </select>
            </div>

            <CheckboxGroup
              title="Тип обучения"
              name="education_types"
              options={EDUCATION_TYPES}
              selected={filters.education_types}
              onChange={handleFilterChange}
              inline
            />

            <CheckboxGroup
              title="Основание поступления"
              name="admission_bases"
              options={ADMISSION_BASES}
              selected={filters.admission_bases}
              onChange={handleFilterChange}
            />

            <div className="filter-group">
              <span className="field-label">Дата зачисления</span>
              <DateField
                label="Дата зачисления"
                value={filters.enrollment_date}
                onChange={value => handleDateChange('enrollment_date', value)}
                markedDates={enrollmentDates}
              />
            </div>

            <fieldset className="filter-group">
              <legend>Период зачисления</legend>
              <div className="date-range">
                <DateField
                  label="Начало периода"
                  placeholder="С какой даты"
                  value={filters.start_date}
                  onChange={value => handleDateChange('start_date', value)}
                  markedDates={enrollmentDates}
                />
                <DateField
                  label="Конец периода"
                  placeholder="По какую дату"
                  value={filters.end_date}
                  onChange={value => handleDateChange('end_date', value)}
                  markedDates={enrollmentDates}
                />
              </div>
            </fieldset>

            <CheckboxGroup
              title="Причина отчисления"
              name="expulsion_reasons"
              options={EXPULSION_REASONS}
              selected={filters.expulsion_reasons}
              onChange={handleFilterChange}
            />
          </div>

          <div className="form-actions">
            <button type="button" className="btn" onClick={resetFilters}>
              Сбросить фильтры
            </button>
          </div>
        </aside>

        <section className="results">
          {error && <div className="error" role="alert">{error}</div>}

          <h2 aria-live="polite">
            {loading && students.length === 0
              ? 'Загрузка...'
              : `${students.length} ${pluralizeStudents(students.length)}`}
          </h2>

          {students.length > 0 ? (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>ФИО</th>
                    <th>Статус</th>
                    <th>Курс</th>
                    <th>Кафедра</th>
                    <th>Направление</th>
                    <th>Тип обучения</th>
                    <th>Основание</th>
                    <th>Гражданство</th>
                    <th>Зачислен</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map(student => (
                    <tr key={student.id}>
                      <td className="cell-name">{student.last_name} {student.first_name} {student.middle_name}</td>
                      <td><span className={`status status-${student.status}`}>{student.status_display}</span></td>
                      <td className="cell-number">{student.course ?? '—'}</td>
                      <td>{student.current_department?.name || 'Не указано'}</td>
                      <td>{student.current_program?.name || 'Не указано'}</td>
                      <td>{student.education_type_display}</td>
                      <td>{student.admission_basis_display}</td>
                      <td>{student.citizenship}</td>
                      <td className="cell-number">{formatDate(student.enrollment_date)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            !loading && !error && (
              <p className="empty">Никого не нашлось. Уберите часть фильтров.</p>
            )
          )}
        </section>
      </main>
    </div>
  );
}

export default App;
