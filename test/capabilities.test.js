import test from 'node:test'
import assert from 'node:assert/strict'
import { capabilities } from '../src/capabilities.js'

test('the overview shows the approved pilot disclosures and destinations', () => {
  assert.deepEqual(capabilities, [
    {
      title: 'Course coverage',
      detail: 'Practise selected Computer Practice N5 and N6 skills. The N5 pilot curriculum review is pending campus endorsement.',
      route: 'learning'
    },
    {
      title: 'Marking',
      detail: 'Timed quizzes are marked automatically after submission.',
      route: 'practice'
    },
    {
      title: 'Practical evidence',
      detail: 'Mastery Pathway saves practical evidence on this device. Export your review to share it with your lecturer.',
      route: 'learning'
    },
    {
      title: 'Progress',
      detail: 'Your quiz answers and practice history are saved in this browser.',
      route: 'progress'
    },
    {
      title: 'Lecturer review',
      detail: 'Use Feedback to save a local course note.',
      route: 'feedback'
    },
    {
      title: 'Notifications',
      detail: 'Open College Notices to read announcements. The device notification test requires browser permission.',
      route: 'notices'
    }
  ])
})
