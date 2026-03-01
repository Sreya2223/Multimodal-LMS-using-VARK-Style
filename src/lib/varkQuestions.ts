export interface VarkQuestion {
  question: string;
  options: { label: string; style: "Visual" | "Auditory" | "Reading" | "Kinesthetic" }[];
}

export const varkQuestions: VarkQuestion[] = [
  {
    question: "When learning something new, I prefer to:",
    options: [
      { label: "Watch a video or look at diagrams", style: "Visual" },
      { label: "Listen to a podcast or lecture", style: "Auditory" },
      { label: "Read a textbook or article", style: "Reading" },
      { label: "Try it out hands-on", style: "Kinesthetic" },
    ],
  },
  {
    question: "When I need directions to a new place, I prefer:",
    options: [
      { label: "A map or visual route", style: "Visual" },
      { label: "Someone to tell me the directions", style: "Auditory" },
      { label: "Written step-by-step instructions", style: "Reading" },
      { label: "To just start driving and figure it out", style: "Kinesthetic" },
    ],
  },
  {
    question: "When studying for an exam, I tend to:",
    options: [
      { label: "Use color-coded notes and charts", style: "Visual" },
      { label: "Record and replay lectures", style: "Auditory" },
      { label: "Rewrite my notes and read them", style: "Reading" },
      { label: "Practice with sample problems", style: "Kinesthetic" },
    ],
  },
  {
    question: "I remember things best when I:",
    options: [
      { label: "See pictures or visual aids", style: "Visual" },
      { label: "Hear them explained aloud", style: "Auditory" },
      { label: "Write them down", style: "Reading" },
      { label: "Physically do them", style: "Kinesthetic" },
    ],
  },
  {
    question: "In a classroom, I learn best from:",
    options: [
      { label: "Slides, videos, and visual presentations", style: "Visual" },
      { label: "Lectures and class discussions", style: "Auditory" },
      { label: "Reading assigned materials", style: "Reading" },
      { label: "Lab work and hands-on activities", style: "Kinesthetic" },
    ],
  },
  {
    question: "When explaining something to others, I tend to:",
    options: [
      { label: "Draw a diagram or show an image", style: "Visual" },
      { label: "Explain it verbally", style: "Auditory" },
      { label: "Write out the explanation", style: "Reading" },
      { label: "Demonstrate it physically", style: "Kinesthetic" },
    ],
  },
  {
    question: "When I'm bored, I prefer to:",
    options: [
      { label: "Browse images or watch videos", style: "Visual" },
      { label: "Listen to music or podcasts", style: "Auditory" },
      { label: "Read a book or article", style: "Reading" },
      { label: "Move around or do something physical", style: "Kinesthetic" },
    ],
  },
  {
    question: "When assembling something new, I prefer:",
    options: [
      { label: "Looking at the pictures in the manual", style: "Visual" },
      { label: "Having someone talk me through it", style: "Auditory" },
      { label: "Reading the written instructions", style: "Reading" },
      { label: "Jumping in and figuring it out", style: "Kinesthetic" },
    ],
  },
  {
    question: "When preparing a presentation, I focus on:",
    options: [
      { label: "Creating compelling slides with visuals and charts", style: "Visual" },
      { label: "Rehearsing what I'll say and how I'll say it", style: "Auditory" },
      { label: "Writing a detailed script or outline", style: "Reading" },
      { label: "Building a demo or interactive prototype", style: "Kinesthetic" },
    ],
  },
  {
    question: "When trying to understand a complex concept, I:",
    options: [
      { label: "Sketch a mind map or flowchart", style: "Visual" },
      { label: "Discuss it with someone or talk it through", style: "Auditory" },
      { label: "Search for detailed written explanations", style: "Reading" },
      { label: "Experiment and tinker with real examples", style: "Kinesthetic" },
    ],
  },
  {
    question: "When choosing an online course, I look for:",
    options: [
      { label: "Courses with lots of infographics and video content", style: "Visual" },
      { label: "Courses with engaging narration and audio lectures", style: "Auditory" },
      { label: "Courses with comprehensive reading materials and PDFs", style: "Reading" },
      { label: "Courses with coding labs, simulations, or projects", style: "Kinesthetic" },
    ],
  },
  {
    question: "After attending a workshop, I best retain information by:",
    options: [
      { label: "Reviewing photos, slides, and visual notes I took", style: "Visual" },
      { label: "Recalling the discussions and verbal explanations", style: "Auditory" },
      { label: "Re-reading my written notes and handouts", style: "Reading" },
      { label: "Practicing the skills and activities we did", style: "Kinesthetic" },
    ],
  },
];

export const calculateVarkScores = (answers: string[]) => {
  const scores: Record<string, number> = { Visual: 0, Auditory: 0, Reading: 0, Kinesthetic: 0 };
  answers.forEach((style) => {
    if (scores[style] !== undefined) scores[style]++;
  });

  const sorted = Object.entries(scores).sort((a, b) => b[1] - a[1]);
  return {
    scores,
    dominant: sorted[0][0],
    secondary: sorted[1][0],
  };
};
