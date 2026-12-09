import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { UserAvatar } from '../components/common/UserAvatar';
import { SKILL_CATEGORIES, SKILL_LEVELS } from '../constants/domain';
import {
  Search,
  PlusCircle,
  BookOpen,
  Users,
  Star,
  X,
  ThumbsUp,
  Compass,
  ArrowRight,
  Plus,
  HandHelping
} from 'lucide-react';

export const SkillCatalog = () => {
  const {
    currentUser,
    skills,
    students,
    skillRequests,
    openBounties,
    requestSkill,
    upvoteSkillRequest,
    addTeachSkill,
    addLearnSkill,
    postOpenBounty,
    closeOpenBounty,
    claimOpenBounty,
    setActiveTab
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All Categories');
  const [requestModalOpen, setRequestModalOpen] = useState(false);
  const [detailSkillModal, setDetailSkillModal] = useState(null);

  const [newSkillName, setNewSkillName] = useState('');
  const [newSkillCategory, setNewSkillCategory] = useState(SKILL_CATEGORIES[1]);

  const activeUserId = currentUser?.userId || currentUser?.id;

  const filteredSkills = skills.filter((skill) => {
    const matchesCategory = selectedCategory === 'All Categories' || skill.category === selectedCategory;
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      skill.name.toLowerCase().includes(q) ||
      skill.description.toLowerCase().includes(q) ||
      (skill.tags && skill.tags.some((t) => t.toLowerCase().includes(q)));
    return matchesCategory && matchesSearch;
  });

  const getTeachersForSkill = (skillId) =>
    students.filter((s) => s.teachSkills?.some((ts) => ts.skillId === skillId));

  const getLearnersForSkill = (skillId) =>
    students.filter((s) => s.learnSkills?.some((ls) => ls.skillId === skillId));

  const handleRequestSubmit = (e) => {
    e.preventDefault();
    if (!newSkillName.trim()) return;
    requestSkill({ skillName: newSkillName.trim(), category: newSkillCategory });
    setNewSkillName('');
    setRequestModalOpen(false);
  };

  const activeBounties = (openBounties || [])
    .filter((b) => b.status === 'Open')
    .sort((a, b) => Number(Boolean(b.priority)) - Number(Boolean(a.priority)));

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <h1 className="page-title">
            <Compass size={22} color="var(--accent-primary)" /> Skill Catalog
          </h1>
          <p className="page-subtitle">
            Browse peer-taught topics, add skills to your profile, or step in on open learning requests.
          </p>
        </div>

        <button type="button" onClick={() => setRequestModalOpen(true)} className="btn btn-primary btn-sm">
          <PlusCircle size={15} /> Add / Request Topic
        </button>
      </div>

      {/* Search & Category Filter Toolbar */}
      <div className="toolbar">
        <div style={{ position: 'relative' }}>
          <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input
            type="text"
            placeholder="Search skills by keyword, category, or tag..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="input-field"
            style={{ paddingLeft: 38 }}
          />
        </div>

        <div className="toolbar-row">
          {SKILL_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`badge ${selectedCategory === cat ? 'badge-primary' : 'badge-neutral'}`}
              style={{ padding: '6px 12px', cursor: 'pointer' }}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Skill Grid */}
      {filteredSkills.length > 0 ? (
        <div className="grid-2">
          {filteredSkills.map((skill) => {
            const teachers = getTeachersForSkill(skill.id);
            const learners = getLearnersForSkill(skill.id);
            const iTeach = currentUser?.teachSkills?.some((ts) => ts.skillId === skill.id);
            const iLearn = currentUser?.learnSkills?.some((ls) => ls.skillId === skill.id);

            return (
              <div key={skill.id} className="card card-hover" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 14 }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 8 }}>
                    <span className="badge badge-primary">{skill.category}</span>
                    {skill.popular && (
                      <span className="badge badge-neutral">
                        <Star size={12} /> Popular
                      </span>
                    )}
                  </div>

                  <h3 style={{ fontSize: '1.05rem', marginBottom: 6 }}>{skill.name}</h3>
                  <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.45, marginBottom: 10 }}>
                    {skill.description}
                  </p>

                  {skill.tags && skill.tags.length > 0 && (
                    <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                      {skill.tags.join(' · ')}
                    </div>
                  )}
                </div>

                <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: 10 }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--accent-primary)', fontWeight: 600 }}>
                      <BookOpen size={14} /> {teachers.length} Mentors
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--text-secondary)', fontWeight: 600 }}>
                      <Users size={14} /> {learners.length} Learners
                    </span>
                  </div>

                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={() => addTeachSkill(skill.name, SKILL_LEVELS.INTERMEDIATE)}
                      disabled={iTeach}
                      className="btn btn-secondary btn-sm"
                      style={{ flex: 1, opacity: iTeach ? 0.55 : 1 }}
                    >
                      <Plus size={13} /> {iTeach ? 'Teaching' : 'I Teach'}
                    </button>
                    <button
                      type="button"
                      onClick={() => addLearnSkill(skill.name, SKILL_LEVELS.BEGINNER)}
                      disabled={iLearn}
                      className="btn btn-secondary btn-sm"
                      style={{ flex: 1, opacity: iLearn ? 0.55 : 1 }}
                    >
                      <Plus size={13} /> {iLearn ? 'Learning' : 'I Learn'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDetailSkillModal(skill)}
                      className="btn btn-ghost btn-sm"
                    >
                      Details <ArrowRight size={13} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="empty-state">
          <p style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
            No skills matching "{searchQuery}" in {selectedCategory}
          </p>
          <div style={{ display: 'flex', gap: 8, marginTop: 4, flexWrap: 'wrap' }}>
            {searchQuery.trim() && (
              <button
                type="button"
                onClick={() => postOpenBounty(searchQuery.trim(), `Looking for peer guidance in ${searchQuery.trim()}`)}
                className="btn btn-primary btn-sm"
              >
                Post Open Learning Request for "{searchQuery.trim()}"
              </button>
            )}
            <button type="button" onClick={() => setRequestModalOpen(true)} className="btn btn-secondary btn-sm">
              Propose to Catalog
            </button>
          </div>
        </div>
      )}

      {/* Open Learning Requests (1-Way Mentorship / Unmatched Counterfactuals) */}
      <section className="card">
        <div className="section-header">
          <h2 className="section-title">
            <HandHelping size={18} color="var(--accent-primary)" /> Open Learning Requests ({activeBounties.length})
          </h2>
        </div>
        <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginBottom: 14 }}>
          When a student cannot find a 2-way swap, they can post an open learning request. Step in to teach 1-way and earn Mentor Credits.
        </p>

        {activeBounties.length > 0 ? (
          <div className="grid-2">
            {activeBounties.map((bounty) => (
              <div key={bounty.id} style={{ background: 'var(--bg-tertiary)', padding: 14, borderRadius: 'var(--radius-md)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>{bounty.skillName}</span>
                    {bounty.priority && <span className="badge badge-primary">Priority</span>}
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: 2 }}>{bounty.goal}</div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: 4 }}>
                    By {bounty.learnerName} · {bounty.hoursPerWeek} hrs/wk · {bounty.format}
                  </div>
                </div>
                {bounty.learnerId !== activeUserId ? (
                  <button type="button" onClick={() => claimOpenBounty(bounty.id)} className="btn btn-primary btn-sm">
                    Step In (+1 Credit)
                  </button>
                ) : (
                  <button type="button" onClick={() => closeOpenBounty(bounty.id)} className="btn btn-secondary btn-sm">
                    Close
                  </button>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
            No open learning requests right now.
          </p>
        )}
      </section>

      {/* Community Skill Requests */}
      <section className="card">
        <div className="section-header">
          <h2 className="section-title">
            <ThumbsUp size={17} color="var(--accent-primary)" /> Community Requested Topics
          </h2>
        </div>
        <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginBottom: 14 }}>
          Upvote topics you would like to teach or learn so moderators can add them to the catalog.
        </p>

        {skillRequests.length > 0 ? (
          <div className="grid-2">
            {skillRequests.map((req) => (
              <div key={req.id} style={{ background: 'var(--bg-tertiary)', padding: 14, borderRadius: 'var(--radius-md)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{req.skillName}</div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                    {req.category} · Requested by {req.requestedBy}
                  </div>
                </div>
                <button type="button" onClick={() => upvoteSkillRequest(req.id)} className="btn btn-secondary btn-sm">
                  <ThumbsUp size={14} color="var(--accent-primary)" /> {req.upvotes}
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
            No pending topic proposals yet.
          </p>
        )}
      </section>

      {/* Request New Skill Modal */}
      {requestModalOpen && (
        <div className="modal-overlay" role="dialog" aria-modal="true" onClick={() => setRequestModalOpen(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 style={{ fontSize: '1.15rem' }}>Propose a New Skill Topic</h2>
              <button type="button" onClick={() => setRequestModalOpen(false)} className="btn-icon" aria-label="Close">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleRequestSubmit}>
              <div className="input-group">
                <label className="input-label">Skill Name</label>
                <input
                  type="text"
                  placeholder="e.g., Rust Programming, Technical Writing..."
                  value={newSkillName}
                  onChange={(e) => setNewSkillName(e.target.value)}
                  className="input-field"
                  required
                />
              </div>

              <div className="input-group">
                <label className="input-label">Category</label>
                <select value={newSkillCategory} onChange={(e) => setNewSkillCategory(e.target.value)} className="select-field">
                  {SKILL_CATEGORIES.filter((c) => c !== 'All Categories').map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" onClick={() => setRequestModalOpen(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Submit Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Skill Detail Modal */}
      {detailSkillModal && (
        <div className="modal-overlay" role="dialog" aria-modal="true" onClick={() => setDetailSkillModal(null)}>
          <div className="modal-content" style={{ maxWidth: 620 }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <span className="badge badge-primary">{detailSkillModal.category}</span>
                <h2 style={{ fontSize: '1.25rem', marginTop: 6 }}>{detailSkillModal.name}</h2>
              </div>
              <button type="button" onClick={() => setDetailSkillModal(null)} className="btn-icon" aria-label="Close">
                <X size={18} />
              </button>
            </div>

            <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', marginBottom: 16 }}>
              {detailSkillModal.description}
            </p>

            <h3 style={{ fontSize: '0.92rem', marginBottom: 10 }}>
              Students Teaching {detailSkillModal.name}
            </h3>

            {getTeachersForSkill(detailSkillModal.id).length > 0 ? (
              <div className="list-stack" style={{ marginBottom: 16 }}>
                {getTeachersForSkill(detailSkillModal.id).map((teacher) => (
                  <div key={teacher.id} style={{ background: 'var(--bg-tertiary)', padding: 12, borderRadius: 'var(--radius-md)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <UserAvatar name={teacher.name} size={36} />
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>{teacher.name}</div>
                        <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>{teacher.major}</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setDetailSkillModal(null);
                        setActiveTab('students');
                      }}
                      className="btn btn-primary btn-sm"
                    >
                      Connect
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-state" style={{ padding: 16 }}>
                <p style={{ fontSize: '0.86rem' }}>No mentors listed for {detailSkillModal.name} yet.</p>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={() => {
                      postOpenBounty(detailSkillModal.name, `Looking for a peer mentor in ${detailSkillModal.name}`);
                      setDetailSkillModal(null);
                    }}
                    className="btn btn-primary btn-sm"
                  >
                    Post Open Request
                  </button>
                  {(currentUser?.mentorCredits || 0) > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        postOpenBounty(detailSkillModal.name, `Looking for a peer mentor in ${detailSkillModal.name}`, 2, true);
                        setDetailSkillModal(null);
                      }}
                      className="btn btn-secondary btn-sm"
                    >
                      Post Priority (1 Credit)
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
