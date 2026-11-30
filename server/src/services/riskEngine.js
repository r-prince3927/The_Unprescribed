export const SIMULATION_DISCLAIMER =
  'POSTGUARD AI is a non-clinical decision-support prototype using simulated data. It does not diagnose complications, prescribe treatment, or replace qualified clinical judgement.';

export const DEMO_THRESHOLDS = {
  spo2Low: 92,
  tempHigh: 38.0,
  tempLow: 36.0,
  hrLow: 50,
  hrHigh: 110,
  rrLow: 10,
  rrHigh: 22,
  sbpLow: 90,
  sbpHigh: 180,
  staleHours: 4
};

/**
 * Evaluates a single observation against transparent, illustrative rules
 * mapped to POSTGUARD AI's four complication scopes:
 * SSI, DVT, Pulmonary Embolism (PE), and Anastomotic Leak.
 */
export function evaluateObservation(observation) {
  if (!observation) {
    return {
      riskLevel: 'No data',
      reviewStatus: 'No data',
      priorityRank: 3,
      dataQualityWarnings: ['No observation recorded yet — incomplete monitoring record'],
      flags: [],
      nursingGuidance: [
        'Record baseline post-operative vital signs and symptom check per ward schedule.'
      ],
      evaluatedAt: null,
      disclaimer: SIMULATION_DISCLAIMER
    };
  }

  const flags = [];
  const nursingGuidance = [];
  const dataQualityWarnings = [];

  // Stale observation check (> 4 hours since last recorded observation)
  if (observation.recordedAt) {
    const ageMs = Date.now() - new Date(observation.recordedAt).getTime();
    const ageHours = ageMs / (1000 * 60 * 60);
    if (Number.isFinite(ageHours) && ageHours > DEMO_THRESHOLDS.staleHours) {
      dataQualityWarnings.push(
        `Latest observation is ${ageHours.toFixed(1)}h old (exceeds ${DEMO_THRESHOLDS.staleHours}h demo round window)`
      );
    }
  }

  // 1. Pulmonary Embolism (PE) / Acute Cardiopulmonary Warning Pattern
  const peReasons = [];
  if (observation.chestPain) peReasons.push('Chest pain reported');
  if (observation.breathlessness) peReasons.push('Breathlessness reported');
  if (Number(observation.spo2) < DEMO_THRESHOLDS.spo2Low) {
    peReasons.push(`SpO₂ ${observation.spo2}% (< ${DEMO_THRESHOLDS.spo2Low}% demo threshold)`);
  }
  if (peReasons.length > 0) {
    flags.push({
      type: 'RESPIRATORY_CARDIOPULMONARY',
      complicationScope: 'Pulmonary Embolism (PE) / Cardiopulmonary',
      severity: 'critical',
      title: 'Possible PE / acute cardiopulmonary warning pattern',
      rationale: `${peReasons.join('; ')}. Immediate clinical escalation required per hospital emergency pathway.`,
      guidance:
        'Consult hospital emergency escalation protocol immediately; notify duty medical/surgical team without waiting for AI or app updates.'
    });
    nursingGuidance.push(
      'PE / Cardiopulmonary prompt: Initiate immediate clinical review and hospital emergency escalation protocol; verify pulse oximetry and airway/breathing status.'
    );
  }

  // 2. Surgical Site Infection (SSI) Warning Signs
  const ssiReasons = [];
  const temp = Number(observation.temperature);
  if (temp >= DEMO_THRESHOLDS.tempHigh) {
    ssiReasons.push(`Temperature ${temp.toFixed(1)}°C (>= ${DEMO_THRESHOLDS.tempHigh}°C)`);
  } else if (temp < DEMO_THRESHOLDS.tempLow) {
    ssiReasons.push(`Temperature ${temp.toFixed(1)}°C (< ${DEMO_THRESHOLDS.tempLow}°C)`);
  }
  if (observation.woundRedness) ssiReasons.push('Wound redness noted');
  if (observation.woundWarmth) ssiReasons.push('Wound warmth noted');
  if (observation.woundDischarge) ssiReasons.push('Wound discharge noted');

  if (ssiReasons.length > 0) {
    flags.push({
      type: 'SURGICAL_SITE',
      complicationScope: 'Surgical Site Infection (SSI)',
      severity: 'warning',
      title: 'Surgical Site Infection (SSI) warning indicators',
      rationale: `${ssiReasons.join('; ')}. Flagged for wound inspection and surgical team review.`,
      guidance:
        'Review wound dressing and aseptic site protocol; document site appearance and escalate to surgical team if fever or discharge persists.'
    });
    nursingGuidance.push(
      'SSI prompt: Inspect surgical incision per approved wound-care protocol and escalate persistent fever or purulent discharge to the surgical team.'
    );
  }

  // 3. Deep Vein Thrombosis (DVT) Warning Signs
  if (observation.calfPain && observation.unilateralLegSwelling) {
    flags.push({
      type: 'UNILATERAL_LEG',
      complicationScope: 'Deep Vein Thrombosis (DVT)',
      severity: 'warning',
      title: 'Deep Vein Thrombosis (DVT) warning indicators',
      rationale:
        'Calf pain recorded together with unilateral leg swelling. Flagged for prompt clinical assessment.',
      guidance:
        'Consult ward VTE/DVT assessment protocol; notify surgical/medical team for clinical evaluation.'
    });
    nursingGuidance.push(
      'DVT prompt: Notify duty clinician for VTE assessment per hospital protocol; avoid vigorous limb massage pending clinical review.'
    );
  }

  // 4. Anastomotic Leak / Abdominal Warning Signs
  if (
    observation.abdominalPain &&
    observation.abdominalDistension &&
    observation.bowelStatus === 'Not passing'
  ) {
    flags.push({
      type: 'ABDOMINAL_WARNING',
      complicationScope: 'Anastomotic Leak / Abdominal',
      severity: 'warning',
      title: 'Anastomotic Leak / abdominal warning indicators',
      rationale:
        'Abdominal pain, abdominal distension, and bowel status "Not passing" recorded together.',
      guidance:
        'Escalate to surgical team for abdominal reassessment; review nil-by-mouth / fluid balance instructions per surgeon protocol.'
    });
    nursingGuidance.push(
      'Abdominal / Anastomotic Leak prompt: Request prompt surgical team reassessment and monitor vital trends closely.'
    );
  }

  // 5. Abnormal Vital-Sign Pattern
  const vitalReasons = [];
  const hr = Number(observation.heartRate);
  const rr = Number(observation.respiratoryRate);
  const sbp = Number(observation.systolicBP);

  if (hr < DEMO_THRESHOLDS.hrLow || hr > DEMO_THRESHOLDS.hrHigh) {
    vitalReasons.push(
      `Heart rate ${hr} bpm (outside ${DEMO_THRESHOLDS.hrLow}–${DEMO_THRESHOLDS.hrHigh} bpm)`
    );
  }
  if (rr < DEMO_THRESHOLDS.rrLow || rr > DEMO_THRESHOLDS.rrHigh) {
    vitalReasons.push(
      `Respiratory rate ${rr} /min (outside ${DEMO_THRESHOLDS.rrLow}–${DEMO_THRESHOLDS.rrHigh} /min)`
    );
  }
  if (sbp < DEMO_THRESHOLDS.sbpLow || sbp > DEMO_THRESHOLDS.sbpHigh) {
    vitalReasons.push(
      `Systolic BP ${sbp} mmHg (outside ${DEMO_THRESHOLDS.sbpLow}–${DEMO_THRESHOLDS.sbpHigh} mmHg)`
    );
  }

  if (vitalReasons.length > 0) {
    flags.push({
      type: 'ABNORMAL_OBSERVATION',
      complicationScope: 'Vital-Sign Observation',
      severity: 'warning',
      title: 'Abnormal vital-sign observation pattern',
      rationale: `${vitalReasons.join('; ')}. Flagged for repeat observation and clinician review.`,
      guidance:
        'Repeat vital-sign measurement to confirm accuracy and consult ward escalation thresholds.'
    });
    nursingGuidance.push(
      'Vital-sign prompt: Repeat observations within 15–30 minutes and escalate per ward early-warning protocol.'
    );
  }

  let riskLevel = 'Low';
  let priorityRank = 2;
  if (flags.some((f) => f.severity === 'critical') || flags.length >= 2) {
    riskLevel = 'High';
    priorityRank = 0;
  } else if (flags.length > 0) {
    riskLevel = 'Medium';
    priorityRank = 1;
  }

  if (nursingGuidance.length === 0) {
    nursingGuidance.push(
      'Continue routine post-operative monitoring rounds per ward schedule. Low risk does not guarantee safety.'
    );
  }

  return {
    riskLevel,
    reviewStatus: riskLevel,
    priorityRank,
    dataQualityWarnings,
    flags,
    nursingGuidance,
    evaluatedAt: observation.recordedAt || new Date().toISOString(),
    disclaimer: SIMULATION_DISCLAIMER
  };
}
