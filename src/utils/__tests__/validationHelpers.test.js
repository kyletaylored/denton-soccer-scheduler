import { describe, it, expect } from 'vitest';
import {
  parseTimeToMinutes,
  hasTimeOverlap,
  isDivisionAllowedOnField,
  detectAllConflicts,
  validateDrop
} from '../validationHelpers.js';

describe('parseTimeToMinutes', () => {
  it('converts 15:00 to 900 minutes', () => {
    expect(parseTimeToMinutes('15:00')).toBe(900);
  });

  it('converts 0:00 to 0 minutes', () => {
    expect(parseTimeToMinutes('0:00')).toBe(0);
  });

  it('converts 23:59 to 1439 minutes', () => {
    expect(parseTimeToMinutes('23:59')).toBe(1439);
  });
});

describe('hasTimeOverlap', () => {
  it('returns true for same field, same date, overlapping times', () => {
    const a1 = {
      fieldId: 'field-1',
      date: '2026-02-10',
      startTime: '15:00',
      endTime: '16:00'
    };
    const a2 = {
      fieldId: 'field-1',
      date: '2026-02-10',
      startTime: '15:30',
      endTime: '16:30'
    };
    expect(hasTimeOverlap(a1, a2)).toBe(true);
  });

  it('returns false for same field, same date, non-overlapping (adjacent)', () => {
    const a1 = {
      fieldId: 'field-1',
      date: '2026-02-10',
      startTime: '15:00',
      endTime: '16:00'
    };
    const a2 = {
      fieldId: 'field-1',
      date: '2026-02-10',
      startTime: '16:00',
      endTime: '17:00'
    };
    expect(hasTimeOverlap(a1, a2)).toBe(false);
  });

  it('returns true for same field, same date, one inside the other', () => {
    const a1 = {
      fieldId: 'field-1',
      date: '2026-02-10',
      startTime: '15:00',
      endTime: '17:00'
    };
    const a2 = {
      fieldId: 'field-1',
      date: '2026-02-10',
      startTime: '15:30',
      endTime: '16:00'
    };
    expect(hasTimeOverlap(a1, a2)).toBe(true);
  });

  it('returns false for different field, same date, overlapping times', () => {
    const a1 = {
      fieldId: 'field-1',
      date: '2026-02-10',
      startTime: '15:00',
      endTime: '16:00'
    };
    const a2 = {
      fieldId: 'field-2',
      date: '2026-02-10',
      startTime: '15:30',
      endTime: '16:30'
    };
    expect(hasTimeOverlap(a1, a2)).toBe(false);
  });

  it('returns false for same field, different date, overlapping times', () => {
    const a1 = {
      fieldId: 'field-1',
      date: '2026-02-10',
      startTime: '15:00',
      endTime: '16:00'
    };
    const a2 = {
      fieldId: 'field-1',
      date: '2026-02-11',
      startTime: '15:30',
      endTime: '16:30'
    };
    expect(hasTimeOverlap(a1, a2)).toBe(false);
  });

  it('returns true for identical time ranges', () => {
    const a1 = {
      fieldId: 'field-1',
      date: '2026-02-10',
      startTime: '15:00',
      endTime: '16:00'
    };
    const a2 = {
      fieldId: 'field-1',
      date: '2026-02-10',
      startTime: '15:00',
      endTime: '16:00'
    };
    expect(hasTimeOverlap(a1, a2)).toBe(true);
  });
});

describe('isDivisionAllowedOnField', () => {
  it('returns true for field with allowedDivisions "U6,U8" and division "U6"', () => {
    const field = { allowedDivisions: 'U6,U8' };
    expect(isDivisionAllowedOnField('U6', field)).toBe(true);
  });

  it('returns false for field with allowedDivisions "U6,U8" and division "U10"', () => {
    const field = { allowedDivisions: 'U6,U8' };
    expect(isDivisionAllowedOnField('U10', field)).toBe(false);
  });

  it('returns true for field with allowedDivisions "ALL"', () => {
    const field = { allowedDivisions: 'ALL' };
    expect(isDivisionAllowedOnField('U10', field)).toBe(true);
  });

  it('returns true for field with no allowedDivisions property', () => {
    const field = {};
    expect(isDivisionAllowedOnField('U10', field)).toBe(true);
  });

  it('returns true for field with allowedDivisions "" (empty string)', () => {
    const field = { allowedDivisions: '' };
    expect(isDivisionAllowedOnField('U10', field)).toBe(true);
  });

  it('handles whitespace in comma-separated list: " U6 , U8 " with "U8"', () => {
    const field = { allowedDivisions: ' U6 , U8 ' };
    expect(isDivisionAllowedOnField('U8', field)).toBe(true);
  });
});

describe('detectAllConflicts', () => {
  it('returns empty array for empty assignments', () => {
    const conflicts = detectAllConflicts([], []);
    expect(conflicts).toEqual([]);
  });

  it('returns conflict for two overlapping assignments on same field', () => {
    const assignments = [
      {
        id: 'a1',
        teamName: 'U10 Thunder',
        division: 'U10',
        fieldId: 'field-1',
        fieldName: 'Field 1',
        date: '2026-02-10',
        startTime: '15:00',
        endTime: '16:00'
      },
      {
        id: 'a2',
        teamName: 'U8 Lightning',
        division: 'U8',
        fieldId: 'field-1',
        fieldName: 'Field 1',
        date: '2026-02-10',
        startTime: '15:30',
        endTime: '16:30'
      }
    ];
    const fields = [];
    const conflicts = detectAllConflicts(assignments, fields);
    expect(conflicts).toHaveLength(1);
    expect(conflicts[0].type).toBe('time-overlap');
    expect(conflicts[0].severity).toBe('error');
    expect(conflicts[0].message).toContain('U10 Thunder');
    expect(conflicts[0].message).toContain('U8 Lightning');
    expect(conflicts[0].message).toContain('Field 1');
  });

  it('returns conflict for division on restricted field', () => {
    const assignments = [
      {
        id: 'a1',
        teamName: 'U10 Thunder',
        division: 'U10',
        fieldId: 'field-1',
        fieldName: 'Field 1',
        date: '2026-02-10',
        startTime: '15:00',
        endTime: '16:00'
      }
    ];
    const fields = [
      {
        id: 'field-1',
        name: 'Field 1',
        allowedDivisions: 'U6,U8'
      }
    ];
    const conflicts = detectAllConflicts(assignments, fields);
    expect(conflicts).toHaveLength(1);
    expect(conflicts[0].type).toBe('field-restriction');
    expect(conflicts[0].severity).toBe('error');
    expect(conflicts[0].message).toContain('U10');
    expect(conflicts[0].message).toContain('Field 1');
  });

  it('returns empty array for no conflicts', () => {
    const assignments = [
      {
        id: 'a1',
        teamName: 'U10 Thunder',
        division: 'U10',
        fieldId: 'field-1',
        fieldName: 'Field 1',
        date: '2026-02-10',
        startTime: '15:00',
        endTime: '16:00'
      },
      {
        id: 'a2',
        teamName: 'U8 Lightning',
        division: 'U8',
        fieldId: 'field-1',
        fieldName: 'Field 1',
        date: '2026-02-10',
        startTime: '16:00',
        endTime: '17:00'
      }
    ];
    const fields = [];
    const conflicts = detectAllConflicts(assignments, fields);
    expect(conflicts).toEqual([]);
  });

  it('returns all conflicts when multiple exist', () => {
    const assignments = [
      {
        id: 'a1',
        teamName: 'U10 Thunder',
        division: 'U10',
        fieldId: 'field-1',
        fieldName: 'Field 1',
        date: '2026-02-10',
        startTime: '15:00',
        endTime: '16:00'
      },
      {
        id: 'a2',
        teamName: 'U8 Lightning',
        division: 'U8',
        fieldId: 'field-1',
        fieldName: 'Field 1',
        date: '2026-02-10',
        startTime: '15:30',
        endTime: '16:30'
      },
      {
        id: 'a3',
        teamName: 'U6 Storm',
        division: 'U6',
        fieldId: 'field-2',
        fieldName: 'Field 2',
        date: '2026-02-10',
        startTime: '15:00',
        endTime: '16:00'
      }
    ];
    const fields = [
      {
        id: 'field-2',
        name: 'Field 2',
        allowedDivisions: 'U8,U10'
      }
    ];
    const conflicts = detectAllConflicts(assignments, fields);
    expect(conflicts.length).toBeGreaterThanOrEqual(2);
    const types = conflicts.map(c => c.type);
    expect(types).toContain('time-overlap');
    expect(types).toContain('field-restriction');
  });
});

describe('validateDrop', () => {
  it('returns valid for no conflicts and division allowed', () => {
    const hypothetical = {
      fieldId: 'field-1',
      date: '2026-02-10',
      startTime: '15:00',
      endTime: '16:00',
      division: 'U10'
    };
    const assignments = [];
    const fields = [
      {
        id: 'field-1',
        name: 'Field 1',
        allowedDivisions: 'ALL'
      }
    ];
    const result = validateDrop(hypothetical, assignments, fields, null);
    expect(result.isValid).toBe(true);
    expect(result.reason).toBeNull();
  });

  it('returns invalid for time overlap', () => {
    const hypothetical = {
      fieldId: 'field-1',
      date: '2026-02-10',
      startTime: '15:30',
      endTime: '16:30',
      division: 'U10'
    };
    const assignments = [
      {
        id: 'a1',
        fieldId: 'field-1',
        date: '2026-02-10',
        startTime: '15:00',
        endTime: '16:00'
      }
    ];
    const fields = [];
    const result = validateDrop(hypothetical, assignments, fields, null);
    expect(result.isValid).toBe(false);
    expect(result.reason).toContain('Time slot occupied');
  });

  it('returns invalid for field restriction', () => {
    const hypothetical = {
      fieldId: 'field-1',
      date: '2026-02-10',
      startTime: '15:00',
      endTime: '16:00',
      division: 'U10'
    };
    const assignments = [];
    const fields = [
      {
        id: 'field-1',
        name: 'Field 1',
        allowedDivisions: 'U6,U8'
      }
    ];
    const result = validateDrop(hypothetical, assignments, fields, null);
    expect(result.isValid).toBe(false);
    expect(result.reason).toContain('U10 not allowed on Field 1');
    expect(result.reason).toContain('U6,U8');
  });

  it('excludes self-overlap when excludeId is provided', () => {
    const hypothetical = {
      fieldId: 'field-1',
      date: '2026-02-10',
      startTime: '15:00',
      endTime: '16:00',
      division: 'U10'
    };
    const assignments = [
      {
        id: 'a1',
        fieldId: 'field-1',
        date: '2026-02-10',
        startTime: '15:00',
        endTime: '16:00'
      }
    ];
    const fields = [];
    const result = validateDrop(hypothetical, assignments, fields, 'a1');
    expect(result.isValid).toBe(true);
    expect(result.reason).toBeNull();
  });
});
