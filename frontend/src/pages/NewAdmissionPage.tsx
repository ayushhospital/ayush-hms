import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { patientsApi, doctorsApi, ipdApi } from '../services/api';
import type { Patient, Doctor } from '../types';
import PageHeader from '../components/ui/PageHeader';
import SegmentedToggle from '../components/ui/SegmentedToggle';

const NewAdmissionPage: React.FC = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [searchResults, setSearchResults] = useState<Patient[]>([]);
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [patientSearch, setPatientSearch] = useState('');
  const [patientSearchMode, setPatientSearchMode] = useState<'phone' | 'uhid'>('phone');
  const [patientError, setPatientError] = useState('');
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [admissionType, setAdmissionType] = useState<'Planned' | 'Emergency' | 'Referral'>('Emergency');
  const [admittingDoctorId, setAdmittingDoctorId] = useState(0);
  const [reason, setReason] = useState('');
  const [initialDiagnosis, setInitialDiagnosis] = useState('');
  const [referralSource, setReferralSource] = useState('Self');
  const [referringProvider, setReferringProvider] = useState('');
  const [wardBed, setWardBed] = useState('');
  const [dept, setDept] = useState('');
  const [attName, setAttName] = useState('');
  const [attRelation, setAttRelation] = useState('Spouse');
  const [attPhone, setAttPhone] = useState('');
  const [attAltPhone, setAttAltPhone] = useState('');
  const [attAddress, setAttAddress] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => { doctorsApi.list().then(d => setDoctors(d)).catch(() => {}); }, []);

  const searchPatients = async () => {
    setPatientError('');
    if (patientSearch.length < 3) return;
    try {
      let result;
      if (patientSearchMode === 'phone') result = await patientsApi.search(patientSearch);
      else result = await patientsApi.searchByUhid(patientSearch);
      setSearchResults(result.patients.map((r: any) => r.patient));
    } catch { setPatientError('Search failed'); }
  };

  const [showReg, setShowReg] = useState(false);
  const [regName, setRegName] = useState('');
  const [regGender, setRegGender] = useState('Male');
  const [regAge, setRegAge] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regErr, setRegErr] = useState('');
  const [regSaving, setRegSaving] = useState(false);

  const registerPatient = async () => {
    setRegErr('');
    if (!regName.trim() || !regPhone.trim() || !regAge) { setRegErr('Name, phone and age are required'); return; }
    setRegSaving(true);
    try {
      const p = await patientsApi.create({
        name: regName.trim(), gender: regGender,
        age: parseInt(regAge, 10), phone_number: regPhone.trim(),
      });
      setSelectedPatient(p);
      setSearchResults([p]);
      setStep(2);
    } catch (err: unknown) {
      setRegErr(err instanceof Error ? err.message : 'Failed to create patient');
    } finally { setRegSaving(false); }
  };

  const submitAdmission = async () => {
    setError('');
    if (!selectedPatient || !admittingDoctorId || !reason.trim() || !attName.trim() || !attPhone.trim()) {
      setError('Please fill all required fields'); return;
    }
    setSubmitting(true);
    try {
      const res = await ipdApi.create({
        patient_id: selectedPatient.id,
        admission_datetime: new Date().toISOString(),
        admission_type: admissionType,
        admitting_doctor_id: admittingDoctorId,
        department: dept || undefined,
        reason_for_admission: reason.trim(),
        initial_diagnosis: initialDiagnosis.trim() || undefined,
        referral_source: referralSource,
        referring_provider: referringProvider.trim() || undefined,
        ward_bed: wardBed.trim() || undefined,
        attendant_name: attName.trim(),
        attendant_relationship: attRelation,
        attendant_phone: attPhone.trim(),
        attendant_alternate_phone: attAltPhone.trim() || undefined,
        attendant_address: attAddress.trim() || undefined,
      });
      navigate('/ipd/admissions/' + res.id);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to create admission');
    } finally { setSubmitting(false); }
  };

  return (<div className="max-w-3xl mx-auto">
    <PageHeader title="New IPD Admission" subtitle="Register a patient and create an inpatient admission"
      actions={<button onClick={() => navigate('/ipd')} className="px-4 py-2 text-xs font-medium text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200">&larr; Back to IPD</button>} />

    <div className="flex gap-2 mb-4">
      {['Select Patient', 'Admission Details', 'Attendant & Confirm'].map((l, i) => (
        <div key={i} className={`px-3 py-1 text-xs font-medium rounded-lg ${step===i+1?'bg-blue-600 text-white':step>i+1?'bg-green-100 text-green-700':'bg-gray-100 text-gray-500'}`}>Step {i+1}: {l}</div>
      ))}
    </div>

    {error && <div className="p-2 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 mb-3">{error}</div>}

    {step === 1 && (<div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
      <h3 className="text-sm font-semibold text-gray-800 mb-3">Select Patient</h3>
      <div className="flex flex-col sm:flex-row sm:items-center gap-2 mb-3">
        <SegmentedToggle
          size="sm"
          ariaLabel="Search patients by"
          value={patientSearchMode}
          onChange={(v) => { setPatientSearchMode(v); setSearchResults([]); setSelectedPatient(null); }}
          options={[
            { value: 'phone', label: 'Phone' },
            { value: 'uhid', label: 'UHID' },
          ]}
        />
        <input type="text" value={patientSearch} onChange={e => setPatientSearch(e.target.value)}
          className="flex-1 min-w-0 px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none" placeholder="Enter phone number or UHID"
          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); searchPatients(); } }} />
        <button onClick={searchPatients} className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700">Search</button>
      </div>
      {patientError && <div className="text-xs text-red-600 mb-2">{patientError}</div>}
      {selectedPatient && <div className="bg-emerald-50 rounded-lg p-3 mb-3"><p className="text-xs font-semibold text-emerald-800">Selected: {selectedPatient.name} ({selectedPatient.uhid})</p><p className="text-xs text-emerald-600">{selectedPatient.gender}, Age {selectedPatient.age} &mdash; {selectedPatient.phone_number}</p></div>}
      {searchResults.map(p => (
        <div key={p.id} className="flex items-center justify-between bg-gray-50 rounded-lg border border-gray-200 px-4 py-2.5 mb-2">
          <div><p className="text-sm font-medium text-gray-800">{p.name}</p><p className="text-[11px] text-gray-500">{p.uhid} | {p.gender}, Age {p.age} | {p.phone_number}</p></div>
          <button onClick={() => { setSelectedPatient(p); setStep(2); }} className="px-3 py-1.5 text-xs font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700">Select</button>
        </div>
      ))}
      <div className="border-t border-gray-100 pt-3 mt-1">
        {searchResults.length === 0 && patientSearch.length >= 3 && !selectedPatient && (
          <div className="mb-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
            No patient found with this {patientSearchMode === 'phone' ? 'phone number' : 'UHID'}. Register a new patient below to continue.
          </div>
        )}
        {!selectedPatient && (
          <button onClick={() => { setShowReg(!showReg); if (!showReg) setRegPhone(patientSearch); }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700">
            {showReg ? 'Hide registration form' : '+ Register a new patient'}
          </button>
        )}
        {showReg && !selectedPatient && (
          <div className="mt-3 w-full rounded-xl border border-gray-200 bg-gray-50 p-4">
            <p className="mb-3 text-xs font-semibold text-gray-700">New Patient Registration</p>
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="sm:col-span-4">
                <label className="mb-1 block text-[11px] font-medium text-gray-500">Full name *</label>
                <input type="text" value={regName} onChange={e => setRegName(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none" placeholder="Patient name" />
              </div>
              <div className="sm:col-span-5">
                <label className="mb-1 block text-[11px] font-medium text-gray-500">Gender</label>
                <SegmentedToggle
                  ariaLabel="Gender"
                  fullWidth
                  value={regGender}
                  onChange={(v) => setRegGender(v)}
                  options={[
                    { value: 'Male', label: 'Male' },
                    { value: 'Female', label: 'Female' },
                    { value: 'Other', label: 'Other' },
                  ]}
                />
              </div>
              <div className="sm:col-span-3">
                <label className="mb-1 block text-[11px] font-medium text-gray-500">Age *</label>
                <input type="number" value={regAge} onChange={e => setRegAge(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none" placeholder="Age" />
              </div>
              <div className="sm:col-span-12">
                <label className="mb-1 block text-[11px] font-medium text-gray-500">Phone number *</label>
                <input type="tel" value={regPhone} onChange={e => setRegPhone(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none" placeholder="Phone number" />
              </div>
            </div>
            {regErr && <p className="mt-2 text-xs text-red-600">{regErr}</p>}
            <div className="mt-3 flex justify-end">
              <button onClick={registerPatient} disabled={regSaving}
                className="px-4 py-2 text-xs font-medium text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 disabled:opacity-50">
                {regSaving ? 'Creating...' : 'Create & Continue'}
              </button>
            </div>
          </div>
        )}
      </div>
      <div className="flex justify-end mt-4">
        <button onClick={() => navigate('/ipd')} className="px-4 py-2 text-xs font-medium text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200">Cancel</button>
      </div>
    </div>)}

    {step === 2 && (<div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
      <h3 className="text-sm font-semibold text-gray-800 mb-3">Admission Details</h3>
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1"><label className="block text-xs font-medium text-gray-600 mb-0.5">Type *</label>
            <SegmentedToggle
              ariaLabel="Admission type"
              fullWidth
              value={admissionType}
              onChange={(v) => setAdmissionType(v)}
              options={[
                { value: 'Planned', label: 'Planned' },
                { value: 'Emergency', label: 'Emergency' },
                { value: 'Referral', label: 'Referral' },
              ]}
            /></div>
          <div className="flex-1"><label className="block text-xs font-medium text-gray-600 mb-0.5">Doctor *</label>
            <select value={admittingDoctorId} onChange={e => setAdmittingDoctorId(parseInt(e.target.value, 10))}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none bg-white">
              <option value="">Select doctor</option>
              {doctors.map(d => <option key={d.id} value={d.id}>{d.name} ({d.department})</option>)}
            </select></div>
        </div>
        <p className="text-[10px] text-gray-400 -mt-1">Type: Planned = booked in advance (e.g. surgery) &bull; Emergency = urgent walk-in &bull; Referral = sent by another doctor/hospital</p>
        <textarea value={reason} onChange={e => setReason(e.target.value)} required rows={3}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none" placeholder="Reason for admission *" />
        <textarea value={initialDiagnosis} onChange={e => setInitialDiagnosis(e.target.value)} rows={2}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none" placeholder="Initial diagnosis (optional)" />
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1"><label className="block text-xs font-medium text-gray-600 mb-0.5">How did the patient arrive?</label>
            <select value={referralSource} onChange={e => { setReferralSource(e.target.value); if (e.target.value === 'Self') setReferringProvider(''); }}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none bg-white">
              <option value="Self">Walk-in / Self</option><option value="Doctor">Referred by a Doctor</option><option value="Hospital">Referred by another Hospital</option><option value="Other">Other</option></select></div>
          <div className="flex-1"><label className="block text-xs font-medium text-gray-600 mb-0.5">Dept</label>
            <input type="text" value={dept} onChange={e => setDept(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none" placeholder="Department" /></div>
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1"><label className="block text-xs font-medium text-gray-600 mb-0.5">Ward/Bed</label>
            <input type="text" value={wardBed} onChange={e => setWardBed(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none" placeholder="e.g. Ward A, Bed 12" /></div>
          {referralSource !== 'Self' && <div className="flex-1"><label className="block text-xs font-medium text-gray-600 mb-0.5">Referred by (name)</label>
            <input type="text" value={referringProvider} onChange={e => setReferringProvider(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none" placeholder="e.g. Dr. Sharma Clinic / City Hospital" /></div>}
        </div>
      </div>
      <div className="flex gap-2 justify-end mt-4">
        <button onClick={() => setStep(1)} className="px-4 py-2 text-xs font-medium text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200">&larr; Back</button>
        <button onClick={() => setStep(3)} className="px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700">Continue &rarr;</button>
      </div>
    </div>)}

    {step === 3 && (<div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
      <h3 className="text-sm font-semibold text-gray-800 mb-3">Attendant &amp; Confirm</h3>
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1"><label className="block text-xs font-medium text-gray-600 mb-0.5">Attendant Name *</label>
            <input type="text" value={attName} onChange={e => setAttName(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none" placeholder="Full name" /></div>
          <div className="flex-1"><label className="block text-xs font-medium text-gray-600 mb-0.5">Relationship *</label>
            <select value={attRelation} onChange={e => setAttRelation(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none bg-white">
              {['Spouse','Parent','Child','Sibling','Relative','Friend','Other'].map(r => <option key={r} value={r}>{r}</option>)}
            </select></div>
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1"><label className="block text-xs font-medium text-gray-600 mb-0.5">Phone *</label>
            <input type="tel" value={attPhone} onChange={e => setAttPhone(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none" placeholder="Phone number" /></div>
          <div className="flex-1"><label className="block text-xs font-medium text-gray-600 mb-0.5">Alt Phone</label>
            <input type="tel" value={attAltPhone} onChange={e => setAttAltPhone(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none" placeholder="Optional" /></div>
        </div>
        <textarea value={attAddress} onChange={e => setAttAddress(e.target.value)} rows={2}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none" placeholder="Address (optional)" />
      </div>
      <div className="bg-gray-50 rounded-lg p-3 mt-3">
        <p className="text-xs font-semibold text-gray-700 mb-1">Summary</p>
        {selectedPatient && <p className="text-xs text-gray-600">Patient: {selectedPatient.name} ({selectedPatient.uhid})</p>}
        <p className="text-xs text-gray-600">Type: {admissionType} | Doctor: {doctors.find(d=>d.id===admittingDoctorId)?.name||'-'}</p>
        <p className="text-xs text-gray-600">Attendant: {attName} ({attRelation}) &mdash; {attPhone}</p>
      </div>
      <div className="flex gap-2 justify-end mt-4">
        <button onClick={() => setStep(2)} className="px-4 py-2 text-xs font-medium text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200">&larr; Back</button>
        <button onClick={submitAdmission} disabled={submitting}
          className="px-5 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50">
          {submitting ? 'Saving...' : 'Save Admission'}</button>
      </div>
    </div>)}
  </div>);
};
export default NewAdmissionPage;
