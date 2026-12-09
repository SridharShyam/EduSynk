import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { UserAvatar } from '../components/common/UserAvatar';
import { Activity, ArrowRightLeft, CheckCircle2, ShieldCheck, Info } from 'lucide-react';

export const MatchEngineView = () => {
  const { students, skills, calculateSynergyScore } = useApp();

  const [studentAId, setStudentAId] = useState(students[0]?.id || '');
  const [studentBId, setStudentBId] = useState(students[1]?.id || '');

  const studentA = students.find((s) => s.id === studentAId) || students[0];
  const studentB = students.find((s) => s.id === studentBId) || students[1];

  if (students.length < 2 || !studentA || !studentB) {
    return (
      <div className="page-stack">
        <div className="page-header">
          <div>
            <h1 className="page-title">
              <Activity size={24} color="var(--accent-emerald)" /> Mutual Synergy Engine
            </h1>
            <p className="page-subtitle">
              Inspect how EduSynk calculates reciprocal compatibility using transparent, rule-based criteria.
            </p>
          </div>
        </div>
        <div className="empty-state">
          <p style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
            At least two registered students are required to compare synergy
          </p>
          <p style={{ fontSize: '0.86rem' }}>
            Register another student account or wait for peers to join the platform to compare reciprocal match scores.
          </p>
        </div>
      </div>
    );
  }

  const synergy = calculateSynergyScore(studentA, studentB);
  const getSkillName = (id) => skills.find((s) => s.id === id || s.skillId === id)?.name || id;

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <h1 className="page-title">
            <Activity size={24} color="var(--accent-emerald)" /> Mutual Synergy Engine
          </h1>
          <p className="page-subtitle">
            Inspect how EduSynk calculates reciprocal compatibility using transparent, rule-based criteria.
          </p>
        </div>
      </div>

      {/* Interactive Comparison Selector */}
      <div className="card">
        <div className="grid-compare">
          {/* Student A */}
          <div style={{ background: 'var(--bg-tertiary)', padding: 16, borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
            <label className="input-label" htmlFor="student-a-select" style={{ display: 'block', marginBottom: 8 }}>
              Student A
            </label>
            <select
              id="student-a-select"
              value={studentAId}
              onChange={(e) => setStudentAId(e.target.value)}
              className="select-field"
              style={{ marginBottom: 12 }}
            >
              {students.map((s) => (
                <option key={s.id} value={s.id}>{s.name} ({s.major})</option>
              ))}
            </select>

            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <UserAvatar name={studentA.name} size={40} />
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>{studentA.name}</div>
                <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                  Teaches: {studentA.teachSkills.map((ts) => getSkillName(ts.skillId)).join(', ')}
                </div>
                <div style={{ fontSize: '0.76rem', color: 'var(--accent-primary)' }}>
                  Wants: {studentA.learnSkills.map((ls) => getSkillName(ls.skillId)).join(', ')}
                </div>
              </div>
            </div>
          </div>

          {/* Swap Indicator */}
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: 'var(--radius-md)',
                background: 'var(--accent-primary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <ArrowRightLeft size={18} color="#ffffff" />
            </div>
          </div>

          {/* Student B */}
          <div style={{ background: 'var(--bg-tertiary)', padding: 16, borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
            <label className="input-label" htmlFor="student-b-select" style={{ display: 'block', marginBottom: 8 }}>
              Student B
            </label>
            <select
              id="student-b-select"
              value={studentBId}
              onChange={(e) => setStudentBId(e.target.value)}
              className="select-field"
              style={{ marginBottom: 12 }}
            >
              {students.map((s) => (
                <option key={s.id} value={s.id}>{s.name} ({s.major})</option>
              ))}
            </select>

            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <UserAvatar name={studentB.name} size={40} />
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>{studentB.name}</div>
                <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                  Teaches: {studentB.teachSkills.map((ts) => getSkillName(ts.skillId)).join(', ')}
                </div>
                <div style={{ fontSize: '0.76rem', color: 'var(--accent-primary)' }}>
                  Wants: {studentB.learnSkills.map((ls) => getSkillName(ls.skillId)).join(', ')}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Results Split */}
      <div className="split-1-2">
        <div className="card" style={{ borderColor: 'rgba(16, 185, 129, 0.35)' }}>
          <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: 6 }}>
            Compatibility Score
          </div>
          <div style={{ fontSize: '3rem', fontWeight: 800, color: 'var(--accent-emerald)', lineHeight: 1.1 }}>
            {synergy.score}%
          </div>
          <div style={{ fontSize: '1rem', fontWeight: 700, marginTop: 8 }}>
            {synergy.isMutual ? '2-Way Reciprocal Swap' : 'Partial Synergy Alignment'}
          </div>
          <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: 8 }}>
            Calculated from mutual skill overlap, schedule availability, learning format, and peer trust ratings.
          </p>

          <div style={{ marginTop: 16, padding: 10, background: 'var(--bg-tertiary)', borderRadius: 'var(--radius-md)', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: 8 }}>
            <ShieldCheck size={16} color="var(--accent-emerald)" />
            <span>Transparent scoring with visible factor weights</span>
          </div>
        </div>

        <div className="card">
          <h2 className="section-title" style={{ marginBottom: 16 }}>
            <Info size={18} color="var(--accent-primary)" /> Score Breakdown
          </h2>

          <div className="list-stack" style={{ gap: 16 }}>
            {synergy.breakdown.map((item, idx) => (
              <div key={idx}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: '0.86rem' }}>
                  <span style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <CheckCircle2 size={15} color={item.points > 0 ? 'var(--accent-emerald)' : 'var(--text-muted)'} />
                    {item.label}
                  </span>
                  <span style={{ fontWeight: 700, color: item.points > 0 ? 'var(--accent-emerald)' : 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                    +{item.points} / {item.max} pts
                  </span>
                </div>
                <div style={{ width: '100%', height: 8, background: 'var(--bg-tertiary)', borderRadius: 'var(--radius-sm)', overflow: 'hidden' }}>
                  <div
                    style={{
                      width: `${(item.points / item.max) * 100}%`,
                      height: '100%',
                      background: item.points === item.max ? 'var(--accent-emerald)' : 'var(--accent-primary)',
                      transition: 'width 200ms ease'
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
