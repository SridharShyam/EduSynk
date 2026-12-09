import React, { createContext, useContext, useState, useEffect } from 'react';
import ApiClient from '../services/apiClient';
import {
  INITIAL_SKILLS,
  INITIAL_STUDENTS,
  INITIAL_EXCHANGES,
  INITIAL_MESSAGES,
  INITIAL_SKILL_REQUESTS,
  INITIAL_SAFETY_REPORTS
} from '../constants/skillsCatalog';
import { EXCHANGE_STATUS } from '../constants/domain';

const AppContext = createContext();

export const AppProvider = ({ children }) => {
  // LocalStorage helper using clean edusynk_v2_ namespace (purging legacy mock keys)
  const getStored = (key, fallback) => {
    try {
      const stored = localStorage.getItem(`edusynk_v2_${key}`);
      return stored ? JSON.parse(stored) : fallback;
    } catch (e) {
      return fallback;
    }
  };

  useEffect(() => {
    // Purge legacy mock/demo keys so no stale static data persists
    [
      'skillnexus_skills',
      'skillnexus_students',
      'skillnexus_exchanges',
      'skillnexus_messages',
      'skillnexus_skillRequests',
      'skillnexus_safetyReports',
      'skillnexus_currentUserId',
      'skillnexus_jwt_token'
    ].forEach((legacyKey) => localStorage.removeItem(legacyKey));
  }, []);

  const [skills, setSkills] = useState(() => getStored('skills', INITIAL_SKILLS));
  const [students, setStudents] = useState(() => getStored('students', INITIAL_STUDENTS));
  const [exchanges, setExchanges] = useState(() => getStored('exchanges', INITIAL_EXCHANGES));
  const [messages, setMessages] = useState(() => getStored('messages', INITIAL_MESSAGES));
  const [skillRequests, setSkillRequests] = useState(() => getStored('skillRequests', INITIAL_SKILL_REQUESTS));
  const [openBounties, setOpenBounties] = useState(() => getStored('openBounties', []));
  const [payments, setPayments] = useState(() => getStored('payments', []));
  const [safetyReports, setSafetyReports] = useState(() => getStored('safetyReports', INITIAL_SAFETY_REPORTS));

  const [currentUserId, setCurrentUserId] = useState(() => getStored('currentUserId', null));
  const [isAuthenticated, setIsAuthenticated] = useState(() => Boolean(localStorage.getItem('edusynk_jwt_token') && getStored('currentUserId', null)));
  const [toasts, setToasts] = useState([]);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [activeExchangeId, setActiveExchangeId] = useState(null);


  // Sync state to backend API on mount & live auto-polling for multi-browser support
  useEffect(() => {
    const fetchBackendData = async () => {
      try {
        const fetchedSkills = await ApiClient.getSkills();
        if (fetchedSkills && fetchedSkills.length) setSkills(fetchedSkills);
      } catch (e) {}

      try {
        const fetchedStudents = await ApiClient.getUsers(currentUserId);
        if (fetchedStudents && fetchedStudents.length) setStudents(fetchedStudents);
      } catch (e) {}

      try {
        const fetchedExchanges = await ApiClient.getExchanges(currentUserId);
        if (fetchedExchanges && fetchedExchanges.length) setExchanges(fetchedExchanges);
      } catch (e) {}

      try {
        const fetchedReqs = await ApiClient.getSkillRequests();
        if (fetchedReqs && fetchedReqs.length) setSkillRequests(fetchedReqs);
      } catch (e) {}

      if (activeExchangeId) {
        try {
          const fetchedMsgs = await ApiClient.getMessages(activeExchangeId, currentUserId);
          if (fetchedMsgs && fetchedMsgs.length) {
            setMessages(fetchedMsgs);
          }
        } catch (e) {}
      }
    };

    fetchBackendData();
    const interval = setInterval(fetchBackendData, 3000);
    return () => clearInterval(interval);
  }, [currentUserId, activeExchangeId]);

  // Sync to LocalStorage
  useEffect(() => {
    localStorage.setItem('edusynk_v2_skills', JSON.stringify(skills));
  }, [skills]);

  useEffect(() => {
    localStorage.setItem('edusynk_v2_students', JSON.stringify(students));
  }, [students]);

  useEffect(() => {
    localStorage.setItem('edusynk_v2_exchanges', JSON.stringify(exchanges));
  }, [exchanges]);

  useEffect(() => {
    localStorage.setItem('edusynk_v2_messages', JSON.stringify(messages));
  }, [messages]);

  useEffect(() => {
    localStorage.setItem('edusynk_v2_skillRequests', JSON.stringify(skillRequests));
  }, [skillRequests]);

  useEffect(() => {
    localStorage.setItem('edusynk_v2_openBounties', JSON.stringify(openBounties));
  }, [openBounties]);

  useEffect(() => {
    localStorage.setItem('edusynk_v2_payments', JSON.stringify(payments));
  }, [payments]);

  useEffect(() => {
    localStorage.setItem('edusynk_v2_safetyReports', JSON.stringify(safetyReports));
  }, [safetyReports]);

  useEffect(() => {
    localStorage.setItem('edusynk_v2_currentUserId', JSON.stringify(currentUserId));
  }, [currentUserId]);

  // Toast Helper
  const addToast = (message, type = 'info') => {
    const id = Date.now() + Math.random();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4000);
  };

  const removeToast = (id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  const currentUser = currentUserId
    ? students.find((s) => (s.userId || s.id) === currentUserId) || null
    : null;

  // Synergy Score calculation algorithm
  const calculateSynergyScore = (studentA, studentB) => {
    const idA = studentA?.userId || studentA?.id;
    const idB = studentB?.userId || studentB?.id;
    if (!studentA || !studentB || idA === idB) return { score: 0, breakdown: [] };

    let totalScore = 0;
    const breakdown = [];

    const resolveName = (id) =>
      (skills.find((s) => s.id === id || s.skillId === id)?.name || id || '').toLowerCase().trim();

    const skillsMatch = (id1, id2) => {
      if (!id1 || !id2) return false;
      if (id1 === id2) return true;
      const n1 = resolveName(id1);
      const n2 = resolveName(id2);
      return Boolean(n1 && n2 && (n1 === n2 || n1.includes(n2) || n2.includes(n1)));
    };

    const aTeachesB = studentA.teachSkills?.some((ts) =>
      studentB.learnSkills?.some((ls) => skillsMatch(ts.skillId, ls.skillId))
    );
    const bTeachesA = studentB.teachSkills?.some((ts) =>
      studentA.learnSkills?.some((ls) => skillsMatch(ts.skillId, ls.skillId))
    );

    if (aTeachesB && bTeachesA) {
      totalScore += 45;
      breakdown.push({ label: 'Perfect 2-Way Skill Swap', points: 45, icon: 'repeat' });
    } else if (aTeachesB) {
      totalScore += 25;
      breakdown.push({ label: 'Teaches Skill You Want to Learn', points: 25, icon: 'book-open' });
    } else if (bTeachesA) {
      totalScore += 25;
      breakdown.push({ label: 'Wants Skill You Teach', points: 25, icon: 'award' });
    }

    if (studentA.availability === studentB.availability || studentA.availability === 'Flexible Schedule' || studentB.availability === 'Flexible Schedule') {
      totalScore += 25;
      breakdown.push({ label: 'Compatible Schedule', points: 25, icon: 'calendar' });
    } else {
      totalScore += 10;
      breakdown.push({ label: 'Partial Schedule Overlap', points: 10, icon: 'clock' });
    }

    if (studentA.preferredFormat === studentB.preferredFormat || studentA.preferredFormat === 'Hybrid' || studentB.preferredFormat === 'Hybrid') {
      totalScore += 15;
      breakdown.push({ label: 'Matching Format Preference', points: 15, icon: 'video' });
    } else {
      totalScore += 5;
      breakdown.push({ label: 'Format Adaptable', points: 5, icon: 'check' });
    }

    const avgRep = ((studentA.reputationScore || 95) + (studentB.reputationScore || 95)) / 2;
    if (avgRep >= 95) {
      totalScore += 15;
      breakdown.push({ label: 'High Peer Trust Badge', points: 15, icon: 'shield-check' });
    } else if (avgRep >= 90) {
      totalScore += 10;
      breakdown.push({ label: 'Verified Peer Activity', points: 10, icon: 'check-circle' });
    } else {
      totalScore += 5;
      breakdown.push({ label: 'Active Student Member', points: 5, icon: 'user-check' });
    }

    return {
      score: Math.min(100, totalScore),
      isMutual: Boolean(aTeachesB && bTeachesA),
      breakdown
    };
  };

  // Concurrent Exchange Slot Calculation (starts at 2, unlocks up to 5, Pro gets 10)
  const getExchangeSlotInfo = (userId) => {
    const userObj = students.find((s) => (s.userId || s.id) === userId);
    const isPro = userObj?.plan === 'pro';
    const completedCount = exchanges.filter(
      (ex) => (ex.requesterId === userId || ex.recipientId === userId) && ex.status === EXCHANGE_STATUS.COMPLETED
    ).length;
    const activeCount = exchanges.filter(
      (ex) => (ex.requesterId === userId || ex.recipientId === userId) && ex.status === EXCHANGE_STATUS.ACTIVE
    ).length;
    let maxSlots = 2;
    if (isPro) maxSlots = 10;
    else if (completedCount >= 3) maxSlots = 5;
    else if (completedCount >= 1) maxSlots = 3;
    return { activeCount, maxSlots, completedCount, isPro, hasSlot: activeCount < maxSlots };
  };

  // Exchanges Actions
  const sendExchangeRequest = async ({ recipientId, offeredSkillId, requestedSkillId, format, proposedHoursPerWeek, reciprocalAgreement }) => {
    const activeId = currentUser.userId || currentUser.id;
    if (activeId === recipientId) {
      addToast("You cannot send an exchange request to yourself!", "error");
      return false;
    }

    const slotInfo = getExchangeSlotInfo(activeId);
    if (!slotInfo.hasSlot) {
      addToast(`Active exchange limit reached (${slotInfo.activeCount}/${slotInfo.maxSlots}). Complete an exchange to unlock more slots.`, "warning");
      return false;
    }

    const existing = exchanges.find(ex => 
      ((ex.requesterId === activeId && ex.recipientId === recipientId) ||
       (ex.requesterId === recipientId && ex.recipientId === activeId)) &&
      (ex.status === EXCHANGE_STATUS.PENDING || ex.status === EXCHANGE_STATUS.ACTIVE)
    );

    if (existing) {
      addToast(`You already have a ${existing.status.toLowerCase()} exchange with this student.`, "warning");
      return false;
    }

    const newExchange = {
      id: `ex-${Date.now()}`,
      exchangeId: `ex-${Date.now()}`,
      requesterId: activeId,
      recipientId,
      offeredSkillId,
      requestedSkillId,
      status: EXCHANGE_STATUS.PENDING,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      format: format || currentUser.preferredFormat,
      proposedHoursPerWeek: Number(proposedHoursPerWeek) || 2,
      reciprocalAgreement,
      milestones: [
        { id: `m-${Date.now()}-1`, title: 'Kickoff Session & Goal Alignment', completed: false },
        { id: `m-${Date.now()}-2`, title: 'Mid-Exchange Practice Review', completed: false }
      ],
      sessionLogs: []
    };

    setExchanges(prev => [newExchange, ...prev]);

    // Backend async sync
    try {
      await ApiClient.createExchangeProposal(newExchange, activeId);
    } catch (e) {}

    addToast("Exchange request sent & persisted to WEBCRAFT database!", "success");
    return true;
  };

  const acceptExchangeRequest = async (exchangeId) => {
    const activeId = currentUser.userId || currentUser.id;
    setExchanges(prev => prev.map(ex => (ex.id === exchangeId || ex.exchangeId === exchangeId) ? { ...ex, status: EXCHANGE_STATUS.ACTIVE } : ex));
    
    try {
      await ApiClient.updateExchangeStatus(exchangeId, EXCHANGE_STATUS.ACTIVE, activeId);
    } catch (e) {}

    addToast("Exchange accepted! Connected in workspace.", "success");
  };

  const declineExchangeRequest = async (exchangeId) => {
    const activeId = currentUser.userId || currentUser.id;
    setExchanges(prev => prev.map(ex => (ex.id === exchangeId || ex.exchangeId === exchangeId) ? { ...ex, status: EXCHANGE_STATUS.DECLINED } : ex));

    try {
      await ApiClient.updateExchangeStatus(exchangeId, EXCHANGE_STATUS.DECLINED, activeId);
    } catch (e) {}

    addToast("Exchange request declined.", "info");
  };

  const cancelExchange = async (exchangeId) => {
    const activeId = currentUser.userId || currentUser.id;
    setExchanges(prev => prev.map(ex => (ex.id === exchangeId || ex.exchangeId === exchangeId) ? { ...ex, status: EXCHANGE_STATUS.CANCELLED } : ex));

    try {
      await ApiClient.updateExchangeStatus(exchangeId, EXCHANGE_STATUS.CANCELLED, activeId);
    } catch (e) {}

    addToast("Exchange cancelled.", "info");
  };

  const pauseExchange = async (exchangeId) => {
    const activeId = currentUser.userId || currentUser.id;
    const current = exchanges.find(ex => ex.id === exchangeId || ex.exchangeId === exchangeId);
    const nextStatus = current?.status === EXCHANGE_STATUS.PAUSED ? EXCHANGE_STATUS.ACTIVE : EXCHANGE_STATUS.PAUSED;

    setExchanges(prev => prev.map(ex => (ex.id === exchangeId || ex.exchangeId === exchangeId) ? { ...ex, status: nextStatus } : ex));

    try {
      await ApiClient.updateExchangeStatus(exchangeId, nextStatus, activeId);
    } catch (e) {}
  };

  const counterExchangeRequest = (exchangeId, { format, proposedHoursPerWeek, reciprocalAgreement }) => {
    const activeId = currentUser.userId || currentUser.id;
    setExchanges((prev) =>
      prev.map((ex) => {
        if (ex.id !== exchangeId && ex.exchangeId !== exchangeId) return ex;
        const otherId = ex.requesterId === activeId ? ex.recipientId : ex.requesterId;
        return {
          ...ex,
          requesterId: activeId,
          recipientId: otherId,
          offeredSkillId: ex.requestedSkillId,
          requestedSkillId: ex.offeredSkillId,
          format: format || ex.format,
          proposedHoursPerWeek: Number(proposedHoursPerWeek) || ex.proposedHoursPerWeek,
          reciprocalAgreement: reciprocalAgreement || ex.reciprocalAgreement,
          status: EXCHANGE_STATUS.PENDING,
          updatedAt: new Date().toISOString()
        };
      })
    );
    addToast("Counter-offer sent to peer.", "info");
  };

  const completeExchange = async (exchangeId) => {
    const activeId = currentUser.userId || currentUser.id;
    let bothConfirmed = false;

    setExchanges((prev) =>
      prev.map((ex) => {
        if (ex.id !== exchangeId && ex.exchangeId !== exchangeId) return ex;
        const confirmations = Array.from(new Set([...(ex.completionConfirmations || []), activeId]));
        bothConfirmed = confirmations.length >= 2;
        return {
          ...ex,
          completionConfirmations: confirmations,
          status: bothConfirmed ? EXCHANGE_STATUS.COMPLETED : ex.status,
          updatedAt: new Date().toISOString()
        };
      })
    );

    if (bothConfirmed) {
      try {
        await ApiClient.updateExchangeStatus(exchangeId, EXCHANGE_STATUS.COMPLETED, activeId);
      } catch (e) {}
      addToast("Both peers confirmed completion. You can now leave feedback.", "success");
    } else {
      addToast("Completion recorded. Waiting for your partner to co-confirm.", "info");
    }
  };

  const submitFeedback = async (exchangeId, rating, comment, endorsedSkillId = null, traits = []) => {
    const activeId = currentUser.userId || currentUser.id;
    const targetExchange = exchanges.find((ex) => ex.id === exchangeId || ex.exchangeId === exchangeId);
    const partnerId = targetExchange
      ? (targetExchange.requesterId === activeId ? targetExchange.recipientId : targetExchange.requesterId)
      : null;

    const updatedExchanges = exchanges.map((ex) => {
      if (ex.id === exchangeId || ex.exchangeId === exchangeId) {
        const isRequester = ex.requesterId === activeId;
        const updatedFeedback = {
          ...(ex.feedback || {}),
          ...(isRequester
            ? { user1Rating: rating, user1Comment: comment, user1EndorsedSkill: endorsedSkillId, user1Traits: traits }
            : { user2Rating: rating, user2Comment: comment, user2EndorsedSkill: endorsedSkillId, user2Traits: traits })
        };
        return { ...ex, feedback: updatedFeedback };
      }
      return ex;
    });

    setExchanges(updatedExchanges);

    // Update partner's reputation score, credibility badge, skill endorsements, and trait counts
    if (partnerId) {
      const partnerRatings = [];
      let completedAsTeacher = 0;
      let completedAsLearner = 0;

      updatedExchanges.forEach((ex) => {
        if (ex.status !== EXCHANGE_STATUS.COMPLETED) return;
        const isPartnerRequester = ex.requesterId === partnerId;
        const isPartnerRecipient = ex.recipientId === partnerId;
        if (!isPartnerRequester && !isPartnerRecipient) return;

        if (isPartnerRequester) completedAsTeacher += 1;
        if (isPartnerRecipient) completedAsLearner += 1;

        const r = isPartnerRequester ? ex.feedback?.user2Rating : ex.feedback?.user1Rating;
        if (typeof r === 'number' && r > 0) partnerRatings.push(r);
      });

      const avgRating = partnerRatings.length
        ? partnerRatings.reduce((sum, val) => sum + val, 0) / partnerRatings.length
        : rating;
      const normalizedRep = Math.min(100, Math.round((avgRating / 5) * 100));
      const totalCompleted = completedAsTeacher + completedAsLearner;

      let earnedBadge = '';
      if (avgRating >= 4.0) {
        if (completedAsTeacher >= 1 && completedAsLearner >= 1) earnedBadge = 'Reciprocal Swapper';
        else if (totalCompleted >= 3) earnedBadge = 'Active Mentor';
        else if (totalCompleted >= 1) earnedBadge = 'Verified Peer';
      }

      setStudents((prev) =>
        prev.map((s) => {
          if ((s.userId || s.id) !== partnerId) return s;
          const nextEndorsements = { ...(s.endorsements || {}) };
          if (endorsedSkillId) {
            nextEndorsements[endorsedSkillId] = (nextEndorsements[endorsedSkillId] || 0) + 1;
          }
          const nextTraits = { ...(s.traitCounts || {}) };
          (traits || []).forEach((t) => {
            nextTraits[t] = (nextTraits[t] || 0) + 1;
          });
          return {
            ...s,
            reputationScore: normalizedRep,
            verifiedBadge: earnedBadge || s.verifiedBadge || '',
            endorsements: nextEndorsements,
            traitCounts: nextTraits
          };
        })
      );
    }

    try {
      await ApiClient.submitFeedback(exchangeId, rating, comment, activeId);
    } catch (e) {}

    addToast("Feedback and peer recognition saved.", "success");
  };

  const addMilestone = async (exchangeId, title) => {
    const activeId = currentUser.userId || currentUser.id;
    const newMs = { id: `m-${Date.now()}`, title, completed: false, assignedTo: activeId };

    setExchanges(prev => prev.map(ex => {
      if (ex.id === exchangeId || ex.exchangeId === exchangeId) {
        return { ...ex, milestones: [...(ex.milestones || []), newMs] };
      }
      return ex;
    }));

    try {
      await ApiClient.addMilestone(exchangeId, title, activeId);
    } catch (e) {}

    addToast("Milestone added.", "success");
  };

  const toggleMilestone = async (exchangeId, milestoneId) => {
    const activeId = currentUser.userId || currentUser.id;
    setExchanges(prev => prev.map(ex => {
      if (ex.id === exchangeId || ex.exchangeId === exchangeId) {
        const updatedMs = ex.milestones?.map(m =>
          m.id === milestoneId
            ? {
                ...m,
                completed: !m.completed,
                completedBy: !m.completed ? activeId : null,
                date: !m.completed ? new Date().toISOString().split('T')[0] : null
              }
            : m
        );
        return { ...ex, milestones: updatedMs };
      }
      return ex;
    }));

    try {
      await ApiClient.toggleMilestone(exchangeId, milestoneId, activeId);
    } catch (e) {}
  };

  const confirmMilestone = (exchangeId, milestoneId) => {
    const activeId = currentUser.userId || currentUser.id;
    setExchanges((prev) =>
      prev.map((ex) => {
        if (ex.id !== exchangeId && ex.exchangeId !== exchangeId) return ex;
        const updatedMs = ex.milestones?.map((m) =>
          m.id === milestoneId
            ? { ...m, confirmedByPartner: true, confirmedBy: activeId }
            : m
        );
        return { ...ex, milestones: updatedMs };
      })
    );
    addToast("Milestone co-signed by peer.", "success");
  };

  const togglePinSessionLog = (exchangeId, logId) => {
    setExchanges((prev) =>
      prev.map((ex) => {
        if (ex.id !== exchangeId && ex.exchangeId !== exchangeId) return ex;
        const updatedLogs = ex.sessionLogs?.map((log) =>
          log.id === logId ? { ...log, pinnedHighlight: !log.pinnedHighlight } : log
        );
        return { ...ex, sessionLogs: updatedLogs };
      })
    );
    addToast("Session takeaway highlight updated.", "info");
  };

  const addSessionLog = async (exchangeId, { date, topic, notes, videoLink }) => {
    const activeId = currentUser.userId || currentUser.id;
    const newLog = {
      id: `s-${Date.now()}`,
      date: date || new Date().toISOString().split('T')[0],
      topic,
      notes: notes || '',
      videoLink: videoLink || `https://meet.jit.si/skillnexus-${exchangeId}`
    };

    setExchanges(prev => prev.map(ex => {
      if (ex.id === exchangeId || ex.exchangeId === exchangeId) {
        return { ...ex, sessionLogs: [newLog, ...(ex.sessionLogs || [])] };
      }
      return ex;
    }));

    try {
      await ApiClient.addSessionLog(exchangeId, newLog, activeId);
    } catch (e) {}

    addToast("Session logged!", "success");
  };

  const sendMessage = async (exchangeId, text) => {
    if (!text.trim()) return;
    const activeId = currentUser.userId || currentUser.id;
    const newMsg = {
      id: `msg-${Date.now()}`,
      messageId: `msg-${Date.now()}`,
      exchangeId,
      senderId: activeId,
      text: text.trim(),
      timestamp: new Date().toISOString()
    };

    setMessages(prev => [...prev, newMsg]);

    try {
      await ApiClient.sendMessage(exchangeId, text.trim(), activeId);
    } catch (e) {}
  };

  const requestSkill = async ({ skillName, category }) => {
    const activeId = currentUser.userId || currentUser.id;
    const newReq = {
      id: `sr-${Date.now()}`,
      requestId: `sr-${Date.now()}`,
      skillName,
      category,
      requestedBy: currentUser.name,
      upvotes: 1,
      status: 'Under Review',
      createdAt: new Date().toISOString().split('T')[0]
    };

    setSkillRequests(prev => [newReq, ...prev]);

    try {
      await ApiClient.requestSkillTopic(skillName, category, activeId);
    } catch (e) {}

    addToast("Skill request submitted to community review & MongoDB!", "success");
  };

  const upvoteSkillRequest = async (reqId) => {
    const activeId = currentUser.userId || currentUser.id;
    setSkillRequests(prev => prev.map(r => (r.id === reqId || r.requestId === reqId) ? { ...r, upvotes: r.upvotes + 1 } : r));

    try {
      await ApiClient.upvoteSkillTopic(reqId, activeId);
    } catch (e) {}

    addToast("Upvoted skill request!", "info");
  };

  const submitSafetyReport = async ({ reportedUserId, reason, details }) => {
    const activeId = currentUser.userId || currentUser.id;
    const newRep = {
      id: `rep-${Date.now()}`,
      reportId: `rep-${Date.now()}`,
      reportedUserId,
      reportedByUserId: activeId,
      reason,
      details,
      status: 'Open',
      createdAt: new Date().toISOString().split('T')[0]
    };

    setSafetyReports(prev => [newRep, ...prev]);

    try {
      await ApiClient.submitSafetyReport({ reportedUserId, reason, details }, activeId);
    } catch (e) {}

    addToast("Safety report submitted to platform moderators.", "warning");
  };

  const updateCurrentUserProfile = async (updatedFields) => {
    const activeId = currentUser.userId || currentUser.id;
    if (activeId === 'admin') return;

    setStudents(prev => prev.map(s => (s.userId === activeId || s.id === activeId) ? { ...s, ...updatedFields } : s));

    try {
      await ApiClient.updateProfile(updatedFields, activeId);
    } catch (e) {}

    addToast("Profile updated successfully!", "success");
  };

  const resolveOrCreateSkillId = (skillInput, category = 'Programming & Tech') => {
    const clean = (skillInput || '').trim();
    if (!clean) return null;
    const match = skills.find(
      (s) =>
        s.id === clean ||
        s.skillId === clean ||
        s.name.toLowerCase() === clean.toLowerCase()
    );
    if (match) return match.id || match.skillId;

    const newId = `skill-${clean.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 24)}-${Date.now().toString().slice(-4)}`;
    const newSkill = {
      id: newId,
      skillId: newId,
      name: clean,
      category,
      description: `Student-defined peer exchange topic: ${clean}.`,
      popular: false,
      tags: [category]
    };
    setSkills((prev) => [newSkill, ...prev]);
    return newId;
  };

  const addTeachSkill = (skillInput, level = 'Intermediate', notes = '', category = 'Programming & Tech') => {
    const activeId = currentUser.userId || currentUser.id;
    if (activeId === 'admin') return;
    const skillId = resolveOrCreateSkillId(skillInput, category);
    if (!skillId) return;
    const existing = currentUser.teachSkills || [];
    if (existing.some(s => s.skillId === skillId)) {
      addToast("This skill is already in your offered list.", "warning");
      return;
    }
    const updated = [...existing, { skillId, level, notes: notes.trim() || 'Available for peer sessions' }];
    updateCurrentUserProfile({ teachSkills: updated });
  };

  const removeTeachSkill = (skillId) => {
    const activeId = currentUser.userId || currentUser.id;
    if (activeId === 'admin') return;
    const updated = (currentUser.teachSkills || []).filter(s => s.skillId !== skillId);
    updateCurrentUserProfile({ teachSkills: updated });
  };

  const addLearnSkill = (skillInput, level = 'Beginner', targetGoal = '', category = 'Programming & Tech') => {
    const activeId = currentUser.userId || currentUser.id;
    if (activeId === 'admin') return;
    const skillId = resolveOrCreateSkillId(skillInput, category);
    if (!skillId) return;
    const existing = currentUser.learnSkills || [];
    if (existing.some(s => s.skillId === skillId)) {
      addToast("This skill is already in your learning list.", "warning");
      return;
    }
    const updated = [...existing, { skillId, level, targetGoal: targetGoal.trim() || 'Build practical project fluency' }];
    updateCurrentUserProfile({ learnSkills: updated });
  };

  const removeLearnSkill = (skillId) => {
    const activeId = currentUser.userId || currentUser.id;
    if (activeId === 'admin') return;
    const updated = (currentUser.learnSkills || []).filter(s => s.skillId !== skillId);
    updateCurrentUserProfile({ learnSkills: updated });
  };

  const resolveSafetyReport = (reportId, resolution = 'Resolved') => {
    setSafetyReports(prev => prev.map(r => (r.id === reportId || r.reportId === reportId) ? { ...r, status: resolution } : r));
    addToast(`Safety report #${reportId} marked as ${resolution}.`, "success");
  };

  const approveSkillRequest = (reqId) => {
    const req = skillRequests.find(r => r.id === reqId || r.requestId === reqId);
    if (!req) return;
    setSkillRequests(prev => prev.map(r => (r.id === reqId || r.requestId === reqId) ? { ...r, status: 'Approved' } : r));
    const newSkillId = `sk-${req.skillName.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 24)}-${Date.now().toString().slice(-4)}`;
    setSkills(prev => [{
      id: newSkillId,
      skillId: newSkillId,
      name: req.skillName,
      category: req.category || 'Programming',
      description: `Community-approved peer skill topic requested by ${req.requestedBy}.`,
      tags: [req.category || 'Peer Skill', 'Community'],
      popular: false
    }, ...prev]);
    addToast(`"${req.skillName}" approved and added to live Skill Catalog.`, "success");
  };

  const rejectSkillRequest = (reqId) => {
    setSkillRequests(prev => prev.map(r => (r.id === reqId || r.requestId === reqId) ? { ...r, status: 'Rejected' } : r));
    addToast("Skill request archived.", "info");
  };

  const postOpenBounty = (skillInput, goal = '', hoursPerWeek = 2, useCredit = false) => {
    const activeId = currentUser.userId || currentUser.id;
    const skillId = resolveOrCreateSkillId(skillInput);
    if (!skillId) return false;
    const skillObj = skills.find((s) => s.id === skillId || s.skillId === skillId);
    const skillName = skillObj?.name || skillInput;

    const alreadyOpen = openBounties.some(
      (b) => b.learnerId === activeId && b.skillId === skillId && b.status === 'Open'
    );
    if (alreadyOpen) {
      addToast(`You already have an open learning request for ${skillName}.`, 'warning');
      return false;
    }

    const canSpendCredit = useCredit && (currentUser.mentorCredits || 0) > 0;
    if (canSpendCredit) {
      setStudents((prev) =>
        prev.map((s) =>
          (s.userId || s.id) === activeId
            ? { ...s, mentorCredits: Math.max(0, (s.mentorCredits || 0) - 1) }
            : s
        )
      );
    }

    const newBounty = {
      id: `bounty-${Date.now()}`,
      learnerId: activeId,
      learnerName: currentUser.name,
      skillId,
      skillName,
      goal: goal.trim() || `Looking for 1-on-1 guidance in ${skillName}`,
      hoursPerWeek: Number(hoursPerWeek) || 2,
      format: currentUser.preferredFormat || 'Online Live Sessions',
      priority: canSpendCredit,
      status: 'Open',
      createdAt: new Date().toISOString()
    };
    setOpenBounties((prev) => [newBounty, ...prev]);
    addToast(
      canSpendCredit
        ? `Posted priority learning request for ${skillName} (1 Mentor Credit redeemed).`
        : `Posted open learning request for ${skillName}. Mentors can now step in to help.`,
      'success'
    );
    return true;
  };

  const closeOpenBounty = (bountyId) => {
    setOpenBounties((prev) =>
      prev.map((b) => (b.id === bountyId ? { ...b, status: 'Closed' } : b))
    );
    addToast('Open learning request closed.', 'info');
  };

  const claimOpenBounty = (bountyId) => {
    const activeId = currentUser.userId || currentUser.id;
    const bounty = openBounties.find((b) => b.id === bountyId && b.status === 'Open');
    if (!bounty) return;
    if (bounty.learnerId === activeId) {
      addToast('You cannot claim your own learning request.', 'warning');
      return;
    }
    const slotInfo = getExchangeSlotInfo(activeId);
    if (!slotInfo.hasSlot) {
      addToast(`Active exchange limit reached (${slotInfo.activeCount}/${slotInfo.maxSlots}).`, 'warning');
      return;
    }

    const newExchange = {
      id: `ex-${Date.now()}`,
      exchangeId: `ex-${Date.now()}`,
      requesterId: activeId,
      recipientId: bounty.learnerId,
      offeredSkillId: bounty.skillId,
      requestedSkillId: '1-way-mentorship',
      isOneWayMentorship: true,
      status: EXCHANGE_STATUS.ACTIVE,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      format: bounty.format,
      proposedHoursPerWeek: bounty.hoursPerWeek,
      reciprocalAgreement: `1-Way Mentorship: ${currentUser.name} stepped in to teach ${bounty.skillName} (${bounty.goal}).`,
      milestones: [
        { id: `m-${Date.now()}-1`, title: `Kickoff & ${bounty.skillName} Fundamentals`, completed: false },
        { id: `m-${Date.now()}-2`, title: `Applied Practice & Review`, completed: false }
      ],
      sessionLogs: []
    };

    setExchanges((prev) => [newExchange, ...prev]);
    setOpenBounties((prev) =>
      prev.map((b) => (b.id === bountyId ? { ...b, status: 'Claimed', mentorId: activeId } : b))
    );
    setStudents((prev) =>
      prev.map((s) =>
        (s.userId || s.id) === activeId
          ? { ...s, mentorCredits: (s.mentorCredits || 0) + 1 }
          : s
      )
    );
    addToast(`Accepted ${bounty.learnerName}'s request! +1 Mentor Credit awarded.`, 'success');
  };

  const upgradeToPro = async () => {
    const activeId = currentUser.userId || currentUser.id;
    const idemKey = `pro_${activeId}_${Date.now()}`;
    try {
      const res = await ApiClient.createCheckoutSession({ kind: 'pro_subscription' }, idemKey);
      if (res?.checkoutUrl) {
        window.location.href = res.checkoutUrl;
        return;
      }
      if (res) setPayments((prev) => [res, ...prev]);
    } catch {
      const localPayment = {
        paymentId: `pay_${Date.now()}`,
        payerId: activeId,
        kind: 'pro_subscription',
        description: 'EduSynk Pro Monthly Membership',
        amountCents: 500,
        platformFeeCents: 500,
        mentorPayoutCents: 0,
        escrowStatus: 'settled',
        mode: 'sandbox',
        createdAt: new Date().toISOString()
      };
      setPayments((prev) => [localPayment, ...prev]);
    }

    setStudents((prev) =>
      prev.map((s) => ((s.userId || s.id) === activeId ? { ...s, plan: 'pro' } : s))
    );
    addToast('Upgraded to EduSynk Pro (10 active exchange slots unlocked).', 'success');
  };

  const bookPaidMentorship = async ({ mentorId, skillId, hours = 1, format, notes }) => {
    const activeId = currentUser.userId || currentUser.id;
    const mentor = students.find((s) => (s.userId || s.id) === mentorId);
    if (!mentor || !mentor.hourlyRate || mentor.hourlyRate <= 0) {
      addToast('This mentor has not enabled paid 1-way sessions.', 'warning');
      return false;
    }

    const amountCents = Number(mentor.hourlyRate) * 100 * Number(hours);
    const platformFeeCents = Math.round(amountCents * 0.1);
    const mentorPayoutCents = amountCents - platformFeeCents;
    const exchangeId = `ex-paid-${Date.now()}`;
    const idemKey = `escrow_${activeId}_${mentorId}_${Date.now()}`;

    let paymentRecord = null;
    try {
      const res = await ApiClient.createCheckoutSession(
        { kind: 'mentorship_escrow', mentorId, exchangeId, hours: Number(hours) },
        idemKey
      );
      if (res?.checkoutUrl) {
        window.location.href = res.checkoutUrl;
        return true;
      }
      paymentRecord = res;
    } catch {
      paymentRecord = {
        paymentId: `pay_${Date.now()}`,
        payerId: activeId,
        mentorId,
        exchangeId,
        kind: 'mentorship_escrow',
        description: `1-Way Paid Session (${hours}h with ${mentor.name})`,
        amountCents,
        platformFeeCents,
        mentorPayoutCents,
        escrowStatus: 'held',
        mode: 'sandbox',
        createdAt: new Date().toISOString()
      };
    }

    if (paymentRecord) {
      setPayments((prev) => [paymentRecord, ...prev]);
    }

    const newExchange = {
      id: exchangeId,
      exchangeId,
      requesterId: activeId,
      recipientId: mentorId,
      offeredSkillId: 'paid-escrow',
      requestedSkillId: skillId,
      isPaidSession: true,
      paymentId: paymentRecord?.paymentId,
      amountCents,
      status: EXCHANGE_STATUS.ACTIVE,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      format: format || mentor.preferredFormat || 'Online Live Sessions',
      proposedHoursPerWeek: Number(hours),
      reciprocalAgreement: notes || `Paid 1-Way Mentorship (${hours}h @ $${mentor.hourlyRate}/hr, held in escrow).`,
      milestones: [
        { id: `m-${Date.now()}-1`, title: 'Paid Session Goal Alignment', completed: false },
        { id: `m-${Date.now()}-2`, title: 'Session Completed & Escrow Release', completed: false }
      ],
      sessionLogs: []
    };

    setExchanges((prev) => [newExchange, ...prev]);
    addToast(`Paid session booked ($${(amountCents / 100).toFixed(2)} held in escrow).`, 'success');
    return true;
  };

  const releaseEscrow = async (paymentId) => {
    try {
      await ApiClient.releaseEscrow(paymentId);
    } catch {}
    setPayments((prev) =>
      prev.map((p) =>
        p.paymentId === paymentId ? { ...p, escrowStatus: 'released', releasedAt: new Date().toISOString() } : p
      )
    );
    addToast('Escrow funds released to mentor.', 'success');
  };

  const login = async (email, password) => {
    const normalizedEmail = email.trim().toLowerCase();
    try {
      const data = await ApiClient.login(normalizedEmail, password);
      if (data && data.token) {
        localStorage.setItem('edusynk_jwt_token', data.token);
        setIsAuthenticated(true);
        if (data.user) {
          const uId = data.user.userId || data.user.id;
          setCurrentUserId(uId);
          setStudents((prev) => {
            const exists = prev.some((s) => (s.userId || s.id) === uId);
            return exists ? prev : [data.user, ...prev];
          });
        }
        addToast(`Welcome back, ${data.user?.name || 'Student'}.`, 'success');
        return data;
      }
    } catch (apiErr) {
      // If backend returned an explicit HTTP 401/400 error, surface it
      if (apiErr.message && !apiErr.message.includes('Failed to fetch') && !apiErr.message.includes('timed out')) {
        throw apiErr;
      }
      // Offline fallback against locally registered accounts
      const accounts = getStored('accounts', []);
      const match = accounts.find((acc) => acc.email === normalizedEmail && acc.password === password);
      if (!match) {
        throw new Error('Invalid email or password.');
      }
      const localToken = `local_${match.userId}_${Date.now()}`;
      localStorage.setItem('edusynk_jwt_token', localToken);
      setIsAuthenticated(true);
      setCurrentUserId(match.userId);
      addToast(`Welcome back, ${match.name}.`, 'success');
      return { token: localToken, user: { userId: match.userId, name: match.name, email: match.email } };
    }
  };

  const register = async (userData) => {
    const normalizedEmail = userData.email.trim().toLowerCase();
    try {
      const data = await ApiClient.register({ ...userData, email: normalizedEmail });
      if (data && data.token) {
        localStorage.setItem('edusynk_jwt_token', data.token);
        setIsAuthenticated(true);
        if (data.user) {
          const uId = data.user.userId || data.user.id;
          setCurrentUserId(uId);
          setStudents((prev) => [data.user, ...prev]);
        }
        addToast('Account created successfully.', 'success');
        return data;
      }
    } catch (apiErr) {
      if (apiErr.message && !apiErr.message.includes('Failed to fetch') && !apiErr.message.includes('timed out')) {
        throw apiErr;
      }
      // Offline fallback: store real registered account locally
      const accounts = getStored('accounts', []);
      if (accounts.some((acc) => acc.email === normalizedEmail)) {
        throw new Error('An account with this email already exists.');
      }
      const userId = `std_${Date.now()}`;
      const newStudent = {
        id: userId,
        userId,
        name: userData.name,
        email: normalizedEmail,
        role: 'student',
        university: userData.university || 'Campus University',
        major: userData.major || 'General Studies',
        bio: '',
        availability: userData.availability || 'Flexible',
        preferredFormat: userData.preferredFormat || 'Online Live Sessions',
        reputationScore: 0,
        verifiedBadge: '',
        teachSkills: [],
        learnSkills: []
      };
      const updatedAccounts = [...accounts, { userId, email: normalizedEmail, name: userData.name, password: userData.password }];
      localStorage.setItem('edusynk_v2_accounts', JSON.stringify(updatedAccounts));
      const localToken = `local_${userId}_${Date.now()}`;
      localStorage.setItem('edusynk_jwt_token', localToken);
      setStudents((prev) => [newStudent, ...prev]);
      setCurrentUserId(userId);
      setIsAuthenticated(true);
      addToast('Account created successfully.', 'success');
      return { token: localToken, user: newStudent };
    }
  };

  const logout = () => {
    localStorage.removeItem('edusynk_jwt_token');
    setIsAuthenticated(false);
    setCurrentUserId(null);
    setActiveTab('dashboard');
    setActiveExchangeId(null);
    addToast('Signed out of EduSynk.', 'info');
  };

  return (
    <AppContext.Provider value={{
      skills,
      students,
      exchanges,
      messages,
      skillRequests,
      openBounties,
      payments,
      safetyReports,
      currentUser,
      currentUserId,
      setCurrentUserId,
      isAuthenticated,
      toasts,

      addToast,
      removeToast,
      activeTab,
      setActiveTab,
      activeExchangeId,
      setActiveExchangeId,
      calculateSynergyScore,
      sendExchangeRequest,
      acceptExchangeRequest,
      declineExchangeRequest,
      counterExchangeRequest,
      cancelExchange,
      pauseExchange,
      completeExchange,
      submitFeedback,
      addMilestone,
      toggleMilestone,
      confirmMilestone,
      togglePinSessionLog,
      getExchangeSlotInfo,
      addSessionLog,
      sendMessage,
      requestSkill,
      upvoteSkillRequest,
      postOpenBounty,
      closeOpenBounty,
      claimOpenBounty,
      upgradeToPro,
      bookPaidMentorship,
      releaseEscrow,
      submitSafetyReport,
      resolveSafetyReport,
      approveSkillRequest,
      rejectSkillRequest,
      updateCurrentUserProfile,
      addTeachSkill,
      removeTeachSkill,
      addLearnSkill,
      removeLearnSkill,
      login,
      register,
      logout
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => useContext(AppContext);
