import React, { useState, useEffect } from 'react';
import { patientsApi, doctorsApi, consultationsApi } from '../services/api';
import { useNavigate } from 'react-router-dom';
import type { PatientSearchResult, Doctor, Patient, ConsultationResponse } from '../types';
import PhoneSearch from '../components/patients/PhoneSearch';
import FamilyList from '../components/patients/FamilyList';
import PatientRegistrationForm from '../components/patients/PatientRegistrationForm';
import ConsultationForm from '../components/consultations/ConsultationForm';
import ConsultationSlip from '../components/consultations/ConsultationSlip';
import PageHeader from '../components/ui/PageHeader';

const VisitStatusPill: React.FC<{ status: string }> = ({ status }) => {
  const map: Record<string, { label: string; cls: string }> = {
    'Active Consultation': { label: 'Active', cls: 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200' },
    'Expired': { label: 'Expired', cls: 'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200' },
  };
  const v = map[status] ?? { label: 'No Consult', cls: 'bg-gray-100 text-gray-500 ring-1 ring-inset ring-gray-200' };
  return (
    <span className={`hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium ${v.cls}`}>
      {v.label}
    </span>
  );
};

const OPDPage: React.FC = () => {
  const navigate = useNavigate();
  
  const [searchResults, setSearchResults] = useState<PatientSearchResult[]>([]);
  const [searchedQuery, setSearchedQuery] = useState('');
  const [searchMode, setSearchMode] = useState<'phone' | 'uhid' | 'date'>('phone');
  const [isSearching, setIsSearching] = useState(false);

  // Restore search from URL params
  useEffect(() => {
    const s = window.location.search;
    if (!s) return;
    try {
      const q = new URLSearchParams(s).get('q');
      const m = new URLSearchParams(s).get('m');
      if (q && m) {
        const mode = m as 'phone' | 'uhid' | 'date';
        setSearchMode(mode);
        if (mode === 'date') {
          const [start, end] = q.split('|');
          setDateStart(start || '');
          setDateEnd(end || '');
        }
        setSearchedQuery(q);
        const timer = setTimeout(() => handleSearch(q, mode), 150);
        return () => clearTimeout(timer);
      }
    } catch {}
  }, []);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [showRegistration, setShowRegistration] = useState(false);
  const [showConsultationForm, setShowConsultationForm] = useState<{ patient: Patient } | null>(null);
  const [printConsultation, setPrintConsultation] = useState<ConsultationResponse | null>(null);
  const [searchError, setSearchError] = useState('');
  const [dateStart, setDateStart] = useState('');
  const [dateEnd, setDateEnd] = useState('');

  // Today's OPD visits — shown on initial load so the page is never blank.
  const [todayVisits, setTodayVisits] = useState<PatientSearchResult[]>([]);
  const [todayLoading, setTodayLoading] = useState(true);
  const [todayError, setTodayError] = useState('');

  const loadTodayVisits = async () => {
    setTodayLoading(true);
    setTodayError('');
    try {
      const d = new Date().toISOString().split('T')[0];
      const result = await patientsApi.searchByDateRange(d, d);
      setTodayVisits(result.patients);
    } catch (err: unknown) {
      setTodayError(err instanceof Error ? err.message : 'Failed to load today\'s visits');
    } finally {
      setTodayLoading(false);
    }
  };

  useEffect(() => { loadTodayVisits(); }, []);

  const loadDoctors = async () => {
    if (doctors.length > 0) return doctors;
    try { const d = await doctorsApi.list(); setDoctors(d); return d; }
    catch { return []; }
  };

  const handleSearch = async (query: string, forcedMode?: 'phone' | 'uhid' | 'date') => {
    const mode = forcedMode || searchMode;
    setIsSearching(true);
    setSearchError(''); setShowRegistration(false); setShowConsultationForm(null); setPrintConsultation(null);
    try {
      let result;
      if (mode === 'phone') result = await patientsApi.search(query);
      else if (mode === 'uhid') result = await patientsApi.searchByUhid(query);
      else if (mode === 'date') result = await patientsApi.searchByDateRange(dateStart, dateEnd);
      if (result) {
        setSearchResults(result.patients);
        setSearchedQuery(query);
      }
    } catch (err: unknown) {
      setSearchError(err instanceof Error ? err.message : 'Search failed');
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  const handleRegisterComplete = async () => {
    setShowRegistration(false);
    loadTodayVisits();
    if (searchedQuery && searchMode === 'phone') await handleSearch(searchedQuery);
  };

  const handleNewConsultation = async (patient: Patient) => {
    await loadDoctors();
    setShowConsultationForm({ patient });
    setPrintConsultation(null);
  };

  const handlePrintExisting = async (consultationId: number) => {
    try { setPrintConsultation(await consultationsApi.get(consultationId)); }
    catch { alert('Failed to load'); }
  };

  const handleConsultationCreated = async (consultation: ConsultationResponse) => {
    setShowConsultationForm(null);
    setPrintConsultation(consultation);
    loadTodayVisits();
    if (searchedQuery && searchMode === 'phone') await handleSearch(searchedQuery);
  };

  const handlePatientChanged = async () => {
    if (searchedQuery && searchMode === 'phone') await handleSearch(searchedQuery);
  };

  const today = () => new Date().toISOString().split('T')[0];

  return (
    <div className="max-w-4xl mx-auto px-2">
      <PageHeader title="OPD — Patient Management" subtitle="Search to find or register a patient" />

      {/* Search mode tabs */}
      <div className="flex gap-2 mb-4">
        {['phone','uhid','date'].map((mode) => (
          <button key={mode} onClick={() => { setSearchMode(mode as 'phone'|'uhid'|'date'); setSearchResults([]); setSearchedQuery(''); setSearchError(''); }}
            className={`px-4 py-1.5 text-xs font-medium rounded-lg transition-colors ${
              searchMode === mode ? 'bg-blue-600 text-white' : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
            }`}>
            {mode === 'phone' ? 'Phone' : mode === 'uhid' ? 'UHID' : 'Date Range'}
          </button>
        ))}
      </div>

      {/* Search input */}
      {searchMode === 'phone' && <PhoneSearch onSearch={handleSearch} loading={false} />}

      {searchMode === 'uhid' && (
        <form onSubmit={(e) => { e.preventDefault(); const v = (document.getElementById('uhid-input') as HTMLInputElement).value.trim(); if (v) handleSearch(v); }} className="bg-white border border-gray-200 rounded-xl shadow-sm w-full sm:w-max">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 px-4 py-2.5">
            <input id="uhid-input" type="text" placeholder="Enter UHID (e.g. AYH-000001)"
              className="w-full sm:w-56 border-0 bg-transparent text-sm outline-none placeholder-gray-400" autoFocus />
            <button type="submit" className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700">Search</button>
          </div>
        </form>
      )}

      {searchMode === 'date' && (
        <form onSubmit={(e) => { e.preventDefault(); if (dateStart && dateEnd) handleSearch(''); }} className="bg-white border border-gray-200 rounded-xl shadow-sm w-full sm:w-max">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 px-4 py-2.5">
            <span className="text-xs text-gray-500">From</span>
            <input type="date" value={dateStart} onChange={(e) => setDateStart(e.target.value)}
              className="w-full sm:w-auto px-3 py-1.5 border border-gray-200 rounded-lg text-sm outline-none" />
            <span className="text-xs text-gray-500">To</span>
            <input type="date" value={dateEnd} onChange={(e) => setDateEnd(e.target.value)}
              className="w-full sm:w-auto px-3 py-1.5 border border-gray-200 rounded-lg text-sm outline-none" />
            <button type="submit" disabled={!dateStart || !dateEnd}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-40">Search</button>
          </div>
        </form>
      )}

      {searchError && <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700">{searchError}</div>}

      {isSearching && <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-xl text-xs text-blue-600 flex items-center gap-2"><span className="w-3 h-3 bg-blue-500 rounded-full animate-pulse"></span>Searching...</div>}

      {searchResults.length > 0 && !showRegistration && !showConsultationForm && !printConsultation && (
        <div className="mt-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-gray-800 m-0">Patient Records</h3>
              <p className="text-[11px] text-gray-500 mt-0.5">{searchResults.length} patient{searchResults.length !== 1 ? 's' : ''} found</p>
            </div>
            <button onClick={() => { setShowRegistration(true); loadDoctors(); }}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700">+ New Registration</button>
          </div>
          <FamilyList patients={searchResults}
            onNewConsultation={handleNewConsultation}
            onPrintExisting={handlePrintExisting}
            onPatientChanged={handlePatientChanged}
            onViewConsultations={(pid) => {
              let q = '';
              if (searchMode === 'phone') q = `?q=${encodeURIComponent(searchedQuery)}&m=phone`;
              else if (searchMode === 'uhid') q = `?q=${encodeURIComponent(searchedQuery)}&m=uhid`;
              else if (searchMode === 'date') q = `?q=${encodeURIComponent(`${dateStart}|${dateEnd}`)}&m=date`;
              navigate(`/opd/patient/${pid}/consultations${q}`);
            }} />
        </div>
      )}

      {searchResults.length === 0 && searchedQuery && !showRegistration && !searchError && (
        <div className="mt-3 text-center py-10 bg-white rounded-xl border border-gray-200 shadow-sm">
          <div className="text-4xl text-gray-300 mb-3">\ud83d\udc64</div>
          <p className="text-gray-700 text-sm font-medium mb-2">No patients found</p>
          <p className="text-[11px] text-gray-500 mb-4">No records matched your search</p>
          <button onClick={() => { setShowRegistration(true); loadDoctors(); }}
            className="px-5 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700">+ New Registration</button>
        </div>
      )}

      {showRegistration && (
        <div className="mt-3">
          <PatientRegistrationForm phone={searchedQuery} doctors={doctors}
            onComplete={handleRegisterComplete} onCancel={() => setShowRegistration(false)} />
        </div>
      )}

      {showConsultationForm && doctors.length > 0 && (
        <div className="mt-3">
          <ConsultationForm patient={showConsultationForm.patient} doctors={doctors}
            onComplete={() => setShowConsultationForm(null)}
            onConsultationCreated={handleConsultationCreated}
            onCancel={() => setShowConsultationForm(null)} />
        </div>
      )}

      {printConsultation && (
        <div className="mt-3">
          <ConsultationSlip consultation={printConsultation} onClose={() => setPrintConsultation(null)} />
        </div>
      )}

      {!searchedQuery && searchResults.length === 0 && !showRegistration && !showConsultationForm && !printConsultation && (
        <div className="mt-6">
          <div className="mb-3 flex items-end justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-gray-800 m-0">Today's OPD Visits</h3>
              <p className="text-[11px] text-gray-500 mt-0.5 m-0">
                {todayLoading
                  ? 'Loading…'
                  : `${todayVisits.length} patient${todayVisits.length !== 1 ? 's' : ''} consulted today`}
              </p>
            </div>
            <button onClick={loadTodayVisits} disabled={todayLoading}
              className="px-3 py-1.5 text-xs font-medium text-gray-600 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-50">
              Refresh
            </button>
          </div>

          {todayError && (
            <div className="mb-3 p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700">{todayError}</div>
          )}

          {todayLoading && todayVisits.length === 0 ? (
            <div className="hms-card px-4 py-6 text-center text-xs text-gray-400">Loading today's visits…</div>
          ) : todayVisits.length === 0 ? (
            <div className="hms-card px-4 py-8 text-center">
              <p className="text-sm font-medium text-gray-700 m-0">No OPD visits recorded today yet</p>
              <p className="text-[11px] text-gray-500 mt-1 m-0">Search by phone, UHID or date range above to find or register a patient.</p>
            </div>
          ) : (
            <div className="hms-card divide-y divide-gray-100 overflow-hidden">
              {todayVisits.map((item) => (
                <div key={item.patient.id} className="flex items-center gap-3 px-4 py-2.5 hover:bg-gray-50 transition-colors">
                  <div className="w-8 h-8 rounded-full bg-blue-50 border border-blue-100 text-blue-600 text-[10px] font-bold uppercase flex items-center justify-center shrink-0">
                    {item.patient.name.trim().slice(0, 2)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-gray-900 m-0 truncate">{item.patient.name}</p>
                    <p className="text-[11px] text-gray-500 m-0 mt-0.5 truncate">
                      {item.patient.uhid} · {item.patient.gender}, Age {item.patient.age} · {item.patient.phone_number}
                    </p>
                  </div>
                  <VisitStatusPill status={item.consultation_status} />
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button onClick={() => handleNewConsultation(item.patient)}
                      className="px-2.5 py-1 text-[11px] font-medium text-white bg-emerald-600 rounded-md hover:bg-emerald-700">
                      Consult
                    </button>
                    <button onClick={() => navigate(`/opd/patient/${item.patient.id}/consultations?q=${today()}|${today()}&m=date`)}
                      className="px-2.5 py-1 text-[11px] font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700">
                      History
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default OPDPage;
