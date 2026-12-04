import { useMemo, useState } from 'react';
import { Download, RotateCcw, Search } from 'lucide-react';
import TestRunner from '../components/TestRunner.jsx';
import PageHeader from '../components/PageHeader.jsx';
import { testCases as caseDefinitions, testTypes } from '../data/testCases.js';

const STORAGE_KEY = 'thread-co-testing-results-v1';
const statuses = ['Not Run', 'Pass', 'Fail', 'Blocked'];

function loadResults() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    return Object.fromEntries(caseDefinitions.map((testCase) => [
      testCase.id,
      { actual: '', status: 'Not Run', ...saved[testCase.id] },
    ]));
  } catch {
    return Object.fromEntries(caseDefinitions.map((testCase) => [
      testCase.id, { actual: '', status: 'Not Run' },
    ]));
  }
}

function csvCell(value) {
  return `"${String(value ?? '').replaceAll('"', '""')}"`;
}

export default function TestingReportPage() {
  const [results, setResults] = useState(loadResults);
  const [type, setType] = useState('All');
  const [search, setSearch] = useState('');
  const [expanded, setExpanded] = useState('');
  const summary = statuses.reduce((accumulator, status) => ({
    ...accumulator,
    [status]: Object.values(results).filter((result) => result.status === status).length,
  }), {});
  const visibleCases = useMemo(() => caseDefinitions.filter((testCase) => {
    const matchesType = type === 'All' || testCase.type === type;
    const query = search.trim().toLowerCase();
    const matchesSearch = !query || `${testCase.id} ${testCase.objective} ${testCase.scenario}`.toLowerCase().includes(query);
    return matchesType && matchesSearch;
  }), [type, search]);

  function updateResult(id, field, value) {
    const next = { ...results, [id]: { ...results[id], [field]: value } };
    setResults(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }

  function resetResults() {
    if (!window.confirm('Clear all recorded test results in this browser?')) return;
    localStorage.removeItem(STORAGE_KEY);
    setResults(loadResults());
  }

  function downloadCsv() {
    const columns = ['Test ID', 'Test Type', 'Scenario', 'Objective', 'Preconditions', 'Input Data', 'Test Steps', 'Expected Output', 'Actual Output', 'Status'];
    const rows = caseDefinitions.map((testCase) => [
      testCase.id, testCase.type, testCase.scenario, testCase.objective,
      testCase.preconditions, testCase.input, testCase.steps, testCase.expected,
      results[testCase.id].actual || 'Not run',
      results[testCase.id].status,
    ]);
    const csv = [columns, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'clothing-store-test-results.csv';
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="testing-report">
      <PageHeader
        eyebrow="QUALITY"
        title="Testing center"
        description="Run checks and record results for the store requirements."
        action={<button className="button button-secondary" onClick={downloadCsv}><Download size={14} />Export results</button>}
      />

      <TestRunner />

      <section className="testing-summary">
        {[
          ['Cases', caseDefinitions.length, 'summary-total'],
          ['Passed', summary.Pass, 'summary-pass'],
          ['Failed', summary.Fail, 'summary-fail'],
          ['Not run', summary['Not Run'], 'summary-pending'],
          ['Blocked', summary.Blocked, 'summary-blocked'],
        ].map(([label, count, className]) => <article className={`card test-summary-card ${className}`} key={label}>
          <span>{label}</span><strong>{count}</strong>
        </article>)}
      </section>

      <div className="testing-toolbar">
        <div className="testing-filters" aria-label="Filter test cases">
          {testTypes.map((item) => <button key={item} className={`filter-chip ${type === item ? 'filter-chip-active' : ''}`} onClick={() => setType(item)}>{item}</button>)}
        </div>
        <div className="search-field"><Search size={14} /><input className="input" placeholder="Search test cases…" value={search} onChange={(event) => setSearch(event.target.value)} /></div>
        <button className="button button-secondary button-small" onClick={resetResults}><RotateCcw size={13} />Clear results</button>
      </div>

      <section className="test-case-list">
        {visibleCases.map((testCase) => {
          const result = results[testCase.id];
          const isExpanded = expanded === testCase.id;
          return <article className="card test-case-card" key={testCase.id}>
            <button className="test-case-heading" onClick={() => setExpanded(isExpanded ? '' : testCase.id)} aria-expanded={isExpanded}>
              <span className="test-case-id">{testCase.id}</span>
              <span className="test-case-type">{testCase.type}</span>
              <span className="test-case-title">{testCase.objective}</span>
              <span className={`test-status status-${result.status.toLowerCase().replace(' ', '-')}`}>{result.status}</span>
              <span className="test-case-toggle">{isExpanded ? 'Hide details' : 'View test'}</span>
            </button>
            {isExpanded && <div className="test-case-details">
              <div className="test-metadata-grid">
                <div><strong>Scenario</strong><span>{testCase.scenario}</span></div>
                <div><strong>Preconditions</strong><span>{testCase.preconditions}</span></div>
                <div><strong>Input data</strong><span>{testCase.input}</span></div>
                <div><strong>Steps</strong><span>{testCase.steps}</span></div>
                <div className="expected-output"><strong>Expected output</strong><span>{testCase.expected}</span></div>
              </div>
              <div className="test-result-form">
                <div className="field"><label htmlFor={`status-${testCase.id}`}>Result</label>
                  <select id={`status-${testCase.id}`} className="select" value={result.status} onChange={(event) => updateResult(testCase.id, 'status', event.target.value)}>
                    {statuses.map((status) => <option key={status}>{status}</option>)}
                  </select>
                </div>
                <div className="field"><label htmlFor={`actual-${testCase.id}`}>Observed output</label>
                  <textarea id={`actual-${testCase.id}`} className="input test-actual-input" placeholder="Enter what happened when you ran this test." value={result.actual} onChange={(event) => updateResult(testCase.id, 'actual', event.target.value)} />
                </div>
                <span className="field-hint">Results are saved in this browser.</span>
              </div>
            </div>}
          </article>;
        })}
        {!visibleCases.length && <div className="card empty-state">No test cases match this filter.</div>}
      </section>
    </div>
  );
}
