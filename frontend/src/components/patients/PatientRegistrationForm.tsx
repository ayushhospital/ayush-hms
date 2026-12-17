import React, { useState } from 'react';
import { patientsApi } from '../../services/api';
import SegmentedToggle from '../ui/SegmentedToggle';
import type { Doctor } from '../../types';

interface PatientRegistrationFormProps {
  phone: string;
  doctors: Doctor[];
  onComplete: () => void;
  onCancel: () => void;
}

const PatientRegistrationForm: React.FC<PatientRegistrationFormProps> = ({
  phone, onComplete, onCancel,
}) => {
  const [name, setName] = useState('');
  const [gender, setGender] = useState('Male');
  const [age, setAge] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successUhid, setSuccessUhid] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const patient = await patientsApi.create({
        name: name.trim(), gender,
        age: parseInt(age, 10), phone_number: phone,
      });
      setSuccessUhid(patient.uhid);
      setTimeout(onComplete, 2000);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Registration failed');
    } finally {
      setSubmitting(false);
    }
  };

  if (successUhid) {
    return (
      <div className="bg-green-50 border border-green-200 rounded-lg p-4 text-center">
        <p className="text-green-700 font-medium text-sm">✓ Registered! UHID: {successUhid}</p>
      </div>
    );
  }

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-5 max-w-sm">
      <h3 className="text-sm font-semibold text-gray-800 mb-4">Register New Patient</h3>
      <form onSubmit={handleSubmit} className="space-y-3">
        <input type="text" value={name}
          onChange={(e) => setName(e.target.value)} required
          className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          placeholder="Patient name" />
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_6rem] gap-2.5 items-end">
          <div>
            <label className="block text-[11px] font-medium text-gray-500 mb-1">Gender</label>
            <SegmentedToggle
              ariaLabel="Gender"
              fullWidth
              value={gender}
              onChange={(v) => setGender(v)}
              options={[
                { value: 'Male', label: 'Male' },
                { value: 'Female', label: 'Female' },
                { value: 'Other', label: 'Other' },
              ]}
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-gray-500 mb-1">Age *</label>
            <input type="number" value={age}
              onChange={(e) => setAge(e.target.value)} required min={0} max={150}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="Age" />
          </div>
        </div>
        <div>
          <input type="tel" value={phone} readOnly
            className="w-full px-3 py-2 border border-gray-200 rounded-md text-sm bg-gray-50 text-gray-500" />
        </div>
        {error && <div className="text-xs text-red-600 bg-red-50 border border-red-100 rounded p-2">{error}</div>}
        <div className="flex gap-2 justify-end pt-1">
          <button type="button" onClick={onCancel}
            className="px-3 py-1.5 text-xs font-medium text-gray-600 bg-gray-100 rounded-md hover:bg-gray-200">Cancel</button>
          <button type="submit" disabled={submitting || !name.trim() || !age}
            className="px-4 py-1.5 text-xs font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50">
            {submitting ? 'Registering...' : 'Register'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default PatientRegistrationForm;