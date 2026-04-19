import { ExerciseDefinition } from "./types";

export const exerciseDatabase: ExerciseDefinition[] = [
  {
    id: "barbell_back_squat",
    name: "Barbell Back Squat",
    location: "Gym",
    muscle: "Legs",
    equipment: "Barbell + rack",
    mediaType: "video",
    mediaUrl: "https://www.pinterest.com/pin/1102326446312490446/",
    defaultSets: 4,
    repRange: "6-8",
    difficulty: "Intermediate",
    restSeconds: 120,
    instructions: [
      "Set feet shoulder-width apart with bar centered on upper back.",
      "Brace core and keep chest up as you descend.",
      "Drive through mid-foot and stand tall without losing posture."
    ],
    progressionTip: "Increase load by 2.5kg once all sets hit top reps."
  },
  {
    id: "bench_press",
    name: "Bench Press",
    location: "Gym",
    muscle: "Chest",
    equipment: "Bench + barbell",
    mediaType: "video",
    mediaUrl: "https://www.pexels.com/video/man-lifting-a-barbell-using-a-bench-4167171/",
    defaultSets: 4,
    repRange: "6-8",
    difficulty: "Intermediate",
    restSeconds: 120,
    instructions: [
      "Retract shoulder blades and plant feet on the floor.",
      "Lower bar to mid-chest with controlled tempo.",
      "Press up while keeping wrists stacked over elbows."
    ],
    progressionTip: "Add 2.5kg once you complete 4 sets at 8 reps."
  },
  {
    id: "lat_pulldown",
    name: "Lat Pulldown",
    location: "Gym",
    muscle: "Back",
    equipment: "Cable machine",
    mediaType: "video",
    mediaUrl: "https://www.pexels.com/video/man-using-gym-equipment-4761794/",
    defaultSets: 3,
    repRange: "10-12",
    difficulty: "Intermediate",
    restSeconds: 90,
    instructions: [
      "Sit upright with chest lifted.",
      "Pull bar toward upper chest by driving elbows down.",
      "Pause briefly and return under control."
    ],
    progressionTip: "Increase weight by one pin after two sessions at 12 reps."
  },
  {
    id: "romanian_deadlift",
    name: "Romanian Deadlift",
    location: "Gym",
    muscle: "Posterior Chain",
    equipment: "Barbell or dumbbells",
    mediaType: "video",
    mediaUrl: "https://www.pexels.com/video/man-lifting-weight-in-a-gym-6456154/",
    defaultSets: 3,
    repRange: "8-10",
    difficulty: "Intermediate",
    restSeconds: 90,
    instructions: [
      "Hold bar close to thighs with soft knees.",
      "Hinge hips back while maintaining neutral spine.",
      "Stop near mid-shin and drive hips forward to stand."
    ],
    progressionTip: "Add 2.5-5kg when form stays solid across all reps."
  },
  {
    id: "walking_lunge",
    name: "Walking Lunge",
    location: "Both",
    muscle: "Legs",
    equipment: "Bodyweight or dumbbells",
    mediaType: "video",
    mediaUrl: "https://media.giphy.com/media/3o7TKMt1VVNkHV2PaE/giphy.gif",
    defaultSets: 3,
    repRange: "10/leg",
    difficulty: "Intermediate",
    restSeconds: 75,
    instructions: [
      "Take a long step and lower rear knee toward the floor.",
      "Keep torso upright and front knee tracking over foot.",
      "Push through front heel and continue forward."
    ],
    progressionTip: "Add dumbbells once bodyweight sets feel stable."
  },
  {
    id: "push_up",
    name: "Push-Up",
    location: "Both",
    muscle: "Chest",
    equipment: "Bodyweight",
    mediaType: "video",
    mediaUrl: "https://media.giphy.com/media/26BRv0ThflsHCqDrG/giphy.gif",
    defaultSets: 4,
    repRange: "8-15",
    difficulty: "Beginner",
    restSeconds: 60,
    instructions: [
      "Place hands just wider than shoulder width.",
      "Keep body in a straight line from head to heels.",
      "Lower chest with control and press up fully."
    ],
    progressionTip: "Elevate feet or add load when 15 reps feel easy."
  },
  {
    id: "dumbbell_row",
    name: "Single-Arm Dumbbell Row",
    location: "Both",
    muscle: "Back",
    equipment: "Dumbbell + bench/support",
    mediaType: "video",
    mediaUrl: "https://www.pexels.com/video/man-doing-one-arm-row-in-gym-6456300/",
    defaultSets: 3,
    repRange: "10-12",
    difficulty: "Intermediate",
    restSeconds: 75,
    instructions: [
      "Support one hand on bench or stable surface.",
      "Pull elbow toward hip while keeping torso square.",
      "Lower slowly to full stretch."
    ],
    progressionTip: "Increase load when you can hold top position each rep."
  },
  {
    id: "goblet_squat",
    name: "Goblet Squat",
    location: "Both",
    muscle: "Legs",
    equipment: "Dumbbell or kettlebell",
    mediaType: "video",
    mediaUrl: "https://www.pexels.com/video/a-man-doing-a-goblet-squat-5585927/",
    defaultSets: 4,
    repRange: "10-12",
    difficulty: "Intermediate",
    restSeconds: 75,
    instructions: [
      "Hold dumbbell close to chest with elbows tucked.",
      "Sit hips down between heels while keeping chest tall.",
      "Drive up and exhale as you stand."
    ],
    progressionTip: "Progress by adding weight or tempo pauses."
  },
  {
    id: "plank",
    name: "Plank",
    location: "Both",
    muscle: "Core",
    equipment: "Bodyweight",
    mediaType: "video",
    mediaUrl: "https://media.giphy.com/media/xT1XGzAnABSXy8DPCU/giphy.gif",
    defaultSets: 3,
    repRange: "45s",
    difficulty: "Beginner",
    restSeconds: 45,
    instructions: [
      "Keep elbows under shoulders and body straight.",
      "Brace abs and squeeze glutes.",
      "Breathe slowly and avoid lower-back sag."
    ],
    progressionTip: "Extend hold by 10s when current duration is stable."
  },
  {
    id: "overhead_press",
    name: "Overhead Press",
    location: "Gym",
    muscle: "Shoulders",
    equipment: "Barbell or dumbbells",
    mediaType: "video",
    mediaUrl: "https://www.pexels.com/video/man-doing-an-overhead-press-6456153/",
    defaultSets: 3,
    repRange: "6-10",
    difficulty: "Intermediate",
    restSeconds: 90,
    instructions: [
      "Start with bar at upper chest and wrists stacked.",
      "Brace core and press bar vertically overhead.",
      "Lower under control to shoulder height."
    ],
    progressionTip: "Use 1-2kg jumps as this lift progresses slower."
  }
  ,
  {
    id: "bodyweight_squat",
    name: "Squat",
    location: "Both",
    muscle: "Legs",
    equipment: "Bodyweight",
    mediaType: "video",
    mediaUrl: "https://media.giphy.com/media/3o7TKP4YyQ4sA7xDra/giphy.gif",
    defaultSets: 4,
    repRange: "12-15",
    difficulty: "Beginner",
    restSeconds: 60,
    instructions: [
      "Stand feet shoulder-width apart with toes slightly out.",
      "Lower hips down and back while keeping chest up.",
      "Drive through heels to return to standing."
    ],
    progressionTip: "Progress with tempo pauses or external load."
  },
  {
    id: "bodyweight_lunge",
    name: "Lunges",
    location: "Both",
    muscle: "Legs",
    equipment: "Bodyweight or dumbbells",
    mediaType: "video",
    mediaUrl: "https://media.giphy.com/media/l0HlQ7LRalQqdWfao/giphy.gif",
    defaultSets: 3,
    repRange: "10/leg",
    difficulty: "Beginner",
    restSeconds: 60,
    instructions: [
      "Step forward and lower rear knee toward floor.",
      "Keep front knee aligned over toes and torso upright.",
      "Push through front heel and alternate sides."
    ],
    progressionTip: "Add dumbbells when bodyweight reps are easy."
  },
  {
    id: "deadlift",
    name: "Conventional Deadlift",
    location: "Gym",
    muscle: "Posterior Chain",
    equipment: "Barbell + plates",
    mediaType: "video",
    mediaUrl: "https://www.pexels.com/video/man-lifting-weight-in-a-gym-6456154/",
    defaultSets: 4,
    repRange: "3-6",
    difficulty: "Advanced",
    restSeconds: 150,
    instructions: [
      "Set mid-foot under bar with shins close and hips hinged.",
      "Brace hard, drive floor away, and keep bar close to legs.",
      "Lock out by squeezing glutes without leaning back."
    ],
    progressionTip: "Increase load in 2.5-5kg jumps while maintaining neutral spine."
  },
  {
    id: "front_squat",
    name: "Front Squat",
    location: "Gym",
    muscle: "Legs",
    equipment: "Barbell + rack",
    mediaType: "video",
    mediaUrl: "https://www.pexels.com/video/a-man-doing-weightlifting-inside-a-gym-5585928/",
    defaultSets: 4,
    repRange: "4-8",
    difficulty: "Advanced",
    restSeconds: 120,
    instructions: [
      "Keep elbows high and bar resting on front delts.",
      "Descend with chest up and knees tracking over toes.",
      "Drive up through mid-foot and maintain upright torso."
    ],
    progressionTip: "Add load only if elbow position and depth stay consistent."
  },
  {
    id: "bulgarian_split_squat",
    name: "Bulgarian Split Squat",
    location: "Both",
    muscle: "Legs",
    equipment: "Bench + dumbbells",
    mediaType: "video",
    mediaUrl: "https://www.pexels.com/video/a-man-doing-a-goblet-squat-5585927/",
    defaultSets: 3,
    repRange: "8-12/leg",
    difficulty: "Intermediate",
    restSeconds: 90,
    instructions: [
      "Place rear foot on bench and keep front foot planted firmly.",
      "Lower with control until front thigh approaches parallel.",
      "Drive through front heel to return to start."
    ],
    progressionTip: "Increase dumbbell load once both legs hit top reps cleanly."
  },
  {
    id: "leg_press",
    name: "Leg Press",
    location: "Gym",
    muscle: "Legs",
    equipment: "Leg press machine",
    mediaType: "video",
    mediaUrl: "https://www.pexels.com/video/man-using-gym-equipment-4761794/",
    defaultSets: 4,
    repRange: "10-15",
    difficulty: "Intermediate",
    restSeconds: 90,
    instructions: [
      "Set feet shoulder-width on platform and keep lower back braced.",
      "Lower sled under control without lifting hips.",
      "Press through full foot and avoid hard knee lockout."
    ],
    progressionTip: "Add one plate increment after two sessions at top reps."
  },
  {
    id: "hip_thrust",
    name: "Barbell Hip Thrust",
    location: "Gym",
    muscle: "Glutes",
    equipment: "Barbell + bench",
    mediaType: "video",
    mediaUrl: "https://www.pexels.com/video/man-lifting-a-barbell-using-a-bench-4167171/",
    defaultSets: 4,
    repRange: "8-12",
    difficulty: "Intermediate",
    restSeconds: 90,
    instructions: [
      "Set upper back on bench with bar positioned over hips.",
      "Drive hips up until torso is parallel to floor.",
      "Pause at lockout and lower under control."
    ],
    progressionTip: "Progress by 2.5-5kg once top reps are controlled."
  },
  {
    id: "incline_dumbbell_press",
    name: "Incline Dumbbell Press",
    location: "Both",
    muscle: "Chest",
    equipment: "Incline bench + dumbbells",
    mediaType: "video",
    mediaUrl: "https://www.pexels.com/video/man-lifting-a-barbell-using-a-bench-4167171/",
    defaultSets: 3,
    repRange: "8-12",
    difficulty: "Intermediate",
    restSeconds: 90,
    instructions: [
      "Set bench at a low incline and keep shoulder blades retracted.",
      "Lower dumbbells to upper chest with neutral wrist position.",
      "Press up and keep elbows under wrists."
    ],
    progressionTip: "Increase 1-2kg per hand when all sets reach top reps."
  },
  {
    id: "weighted_dip",
    name: "Weighted Dip",
    location: "Gym",
    muscle: "Chest",
    equipment: "Dip bars + weight belt",
    mediaType: "video",
    mediaUrl: "https://www.pexels.com/video/man-exercising-with-a-bar-4754145/",
    defaultSets: 4,
    repRange: "5-8",
    difficulty: "Advanced",
    restSeconds: 120,
    instructions: [
      "Lean slightly forward and keep shoulders depressed.",
      "Lower until upper arms are near parallel to floor.",
      "Press up strongly while maintaining torso control."
    ],
    progressionTip: "Add 2.5kg when you can complete 4x8 with clean depth."
  },
  {
    id: "pull_up",
    name: "Pull-Up",
    location: "Both",
    muscle: "Back",
    equipment: "Pull-up bar",
    mediaType: "video",
    mediaUrl: "https://www.pexels.com/video/man-doing-pullups-7674495/",
    defaultSets: 4,
    repRange: "6-10",
    difficulty: "Intermediate",
    restSeconds: 90,
    instructions: [
      "Start from a dead hang with core tight and ribs down.",
      "Pull elbows toward hips and bring chest to bar.",
      "Lower to full extension with control."
    ],
    progressionTip: "Add external load once bodyweight sets exceed 10 reps."
  },
  {
    id: "barbell_row",
    name: "Bent-Over Barbell Row",
    location: "Gym",
    muscle: "Back",
    equipment: "Barbell",
    mediaType: "video",
    mediaUrl: "https://www.pexels.com/video/man-doing-one-arm-row-in-gym-6456300/",
    defaultSets: 4,
    repRange: "6-10",
    difficulty: "Intermediate",
    restSeconds: 90,
    instructions: [
      "Hinge at hips and keep torso stable.",
      "Row bar toward lower ribs while keeping wrists neutral.",
      "Lower bar with control and maintain back tension."
    ],
    progressionTip: "Progress load when torso angle and range stay consistent."
  },
  {
    id: "face_pull",
    name: "Face Pull",
    location: "Gym",
    muscle: "Shoulders",
    equipment: "Cable + rope",
    mediaType: "video",
    mediaUrl: "https://www.pexels.com/video/man-using-gym-equipment-4761794/",
    defaultSets: 3,
    repRange: "12-20",
    difficulty: "Intermediate",
    restSeconds: 60,
    instructions: [
      "Set cable at forehead height and hold rope with thumbs back.",
      "Pull rope toward eyes while flaring elbows out.",
      "Pause in contracted position before controlled return."
    ],
    progressionTip: "Add one pin only when scapular control stays perfect."
  },
  {
    id: "lateral_raise",
    name: "Dumbbell Lateral Raise",
    location: "Both",
    muscle: "Shoulders",
    equipment: "Dumbbells",
    mediaType: "video",
    mediaUrl: "https://www.pexels.com/video/man-working-out-with-dumbbells-3837787/",
    defaultSets: 4,
    repRange: "12-20",
    difficulty: "Intermediate",
    restSeconds: 60,
    instructions: [
      "Keep soft elbows and raise arms in the scapular plane.",
      "Lift to shoulder height without shrugging.",
      "Lower slowly to keep tension on delts."
    ],
    progressionTip: "Progress with small increments and strict tempo."
  },
  {
    id: "barbell_curl",
    name: "Barbell Curl",
    location: "Both",
    muscle: "Arms",
    equipment: "Barbell or EZ bar",
    mediaType: "video",
    mediaUrl: "https://www.pexels.com/video/man-holding-a-barbell-3838389/",
    defaultSets: 3,
    repRange: "8-12",
    difficulty: "Intermediate",
    restSeconds: 60,
    instructions: [
      "Stand tall with elbows close to torso.",
      "Curl without swinging hips or shoulders.",
      "Lower fully to stretch biceps each rep."
    ],
    progressionTip: "Increase load when 12 reps stay strict and controlled."
  },
  {
    id: "triceps_pushdown",
    name: "Triceps Pushdown",
    location: "Gym",
    muscle: "Arms",
    equipment: "Cable + straight bar/rope",
    mediaType: "video",
    mediaUrl: "https://www.pexels.com/video/man-using-gym-equipment-4761794/",
    defaultSets: 3,
    repRange: "10-15",
    difficulty: "Intermediate",
    restSeconds: 60,
    instructions: [
      "Keep elbows fixed at sides and shoulders down.",
      "Press handle to full extension with wrist neutral.",
      "Return slowly without letting elbows drift."
    ],
    progressionTip: "Add one pin once all sets hit top reps cleanly."
  },
  {
    id: "hanging_leg_raise",
    name: "Hanging Leg Raise",
    location: "Gym",
    muscle: "Core",
    equipment: "Pull-up bar",
    mediaType: "video",
    mediaUrl: "https://www.pexels.com/video/man-doing-pullups-7674495/",
    defaultSets: 3,
    repRange: "8-15",
    difficulty: "Intermediate",
    restSeconds: 60,
    instructions: [
      "Hang with shoulders active and pelvis tucked slightly.",
      "Raise legs by curling pelvis up, not swinging.",
      "Lower under control to reduce momentum."
    ],
    progressionTip: "Progress from bent-knee to straight-leg raises."
  },
  {
    id: "ab_wheel_rollout",
    name: "Ab Wheel Rollout",
    location: "Both",
    muscle: "Core",
    equipment: "Ab wheel",
    mediaType: "video",
    mediaUrl: "https://www.pexels.com/video/man-working-out-on-a-mat-4498584/",
    defaultSets: 3,
    repRange: "6-12",
    difficulty: "Beginner",
    restSeconds: 75,
    instructions: [
      "Start on knees with spine neutral and glutes tight.",
      "Roll forward only as far as core tension is maintained.",
      "Pull back using abs while avoiding lower-back arch."
    ],
    progressionTip: "Increase range before increasing reps."
  },
  {
    id: "power_clean",
    name: "Power Clean",
    location: "Gym",
    muscle: "Full Body",
    equipment: "Barbell + bumper plates",
    mediaType: "video",
    mediaUrl: "https://www.pexels.com/video/man-lifting-weight-in-a-gym-6456154/",
    defaultSets: 5,
    repRange: "2-4",
    difficulty: "Advanced",
    restSeconds: 150,
    instructions: [
      "Set strong start position with lats tight and bar over mid-foot.",
      "Drive powerfully through hips and shrug to accelerate bar.",
      "Receive bar in front rack with stable quarter squat."
    ],
    progressionTip: "Only progress load if bar path and catch remain crisp."
  },
  {
    id: "snatch_pull",
    name: "Snatch Pull",
    location: "Gym",
    muscle: "Full Body",
    equipment: "Barbell + bumper plates",
    mediaType: "video",
    mediaUrl: "https://www.pexels.com/video/man-lifting-weight-in-a-gym-6456154/",
    defaultSets: 5,
    repRange: "2-5",
    difficulty: "Advanced",
    restSeconds: 150,
    instructions: [
      "Use snatch-width grip and maintain constant back angle early.",
      "Extend violently through hips and ankles at top pull.",
      "Keep bar close and finish with high elbows."
    ],
    progressionTip: "Progress slowly; prioritize speed and technical precision."
  },
  {
    id: "muscle_up",
    name: "Bar Muscle-Up",
    location: "Gym",
    muscle: "Upper Body",
    equipment: "High pull-up bar",
    mediaType: "video",
    mediaUrl: "https://www.pexels.com/video/man-doing-pullups-7674495/",
    defaultSets: 4,
    repRange: "3-6",
    difficulty: "Advanced",
    restSeconds: 120,
    instructions: [
      "Generate controlled swing and pull explosively to chest height.",
      "Transition wrists over bar quickly at peak pull.",
      "Press out to full support with locked elbows."
    ],
    progressionTip: "Build with weighted pull-ups and deep straight-bar dips."
  },
  {
    id: "pistol_squat",
    name: "Pistol Squat",
    location: "Both",
    muscle: "Legs",
    equipment: "Bodyweight",
    mediaType: "video",
    mediaUrl: "https://www.pexels.com/video/a-man-doing-a-goblet-squat-5585927/",
    defaultSets: 3,
    repRange: "4-8/leg",
    difficulty: "Advanced",
    restSeconds: 90,
    instructions: [
      "Keep one leg extended and descend under control on working leg.",
      "Maintain balance with arms forward and chest lifted.",
      "Drive through full foot to stand without collapsing knee."
    ],
    progressionTip: "Use assisted range first, then reduce assistance over time."
  },
  {
    id: "handstand_push_up",
    name: "Handstand Push-Up",
    location: "Both",
    muscle: "Shoulders",
    equipment: "Wall support",
    mediaType: "video",
    mediaUrl: "https://www.pexels.com/video/man-doing-pushups-3757375/",
    defaultSets: 4,
    repRange: "3-8",
    difficulty: "Advanced",
    restSeconds: 120,
    instructions: [
      "Kick up to a stable wall handstand and brace core.",
      "Lower until head lightly contacts target range point.",
      "Press vertically while keeping body line tight."
    ],
    progressionTip: "Progress from pike push-ups and partial ROM variants."
  }
];



