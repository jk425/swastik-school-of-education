/**
 * Security Rules Verification Spec for Swasti School of Education
 * Verifies the "Dirty Dozen" attack payloads against Firestore Security Rules.
 */
export const dirtyDozenSecuritySpec = [
  {
    name: '1. Self-Admin Escalation',
    path: '/profiles/student_1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { uid: 'student_1', displayName: 'Attacker', role: 'admin', grade: 10, section: 'A' },
  },
  {
    name: '2. Cross-User PII Read',
    path: '/users/other_student',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '3. Shadow Field Injection',
    path: '/doubts/doubt_1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { id: 'doubt_1', title: 'Help', isFeatured: true },
  },
  {
    name: '4. Unverified Email Spoof',
    path: '/homeworks/hw_1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    auth: { email: 'jkkaushik86@gmail.com', email_verified: false },
  },
  {
    name: '5. ID Poisoning',
    path: '/doubts/' + 'a'.repeat(250),
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '6. Student Self-Grading',
    path: '/submissions/sub_1',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: { status: 'graded', marks: 100 },
  },
  {
    name: '7. Post-Grading Edit',
    path: '/submissions/sub_graded',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: { answerText: 'Edited after grading' },
  },
  {
    name: '8. Impersonated Doubt Author',
    path: '/doubts/doubt_2',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { id: 'doubt_2', authorId: 'other_uid' },
  },
  {
    name: '9. Orphaned Live Message',
    path: '/liveClasses/nonexistent_class/messages/msg_1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '10. Forged Client Timestamp',
    path: '/doubts/doubt_3',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { createdAt: '2020-01-01T00:00:00Z' },
  },
  {
    name: '11. Non-Teacher Homework Creation',
    path: '/homeworks/hw_2',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '12. Blanket Submissions List Scrape',
    path: '/submissions',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
  },
];
