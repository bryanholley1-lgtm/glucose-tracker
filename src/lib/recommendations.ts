import type { GlucoseStats, TimeOfDay } from './analysis'
import { TARGET_HIGH, TIME_OF_DAY_LABELS } from './analysis'

export type Severity = 'urgent' | 'warning' | 'info' | 'good'

export interface Recommendation {
  id: string
  severity: Severity
  title: string
  /** Why this rule fired, citing the user's numbers */
  reason: string
  tips: string[]
  foods?: { eat: string[]; limit: string[] }
}

const SEVERITY_ORDER: Record<Severity, number> = { urgent: 0, warning: 1, info: 2, good: 3 }

/**
 * Rule-based diet guidance derived from ADA Standards of Care targets:
 * fasting 80-130 mg/dL, 1-2 hr after meals < 180 mg/dL, time in range > 70%,
 * time below 70 mg/dL < 4%, CV <= 36%, A1C < 7%, BP < 130/80.
 */
export function generateRecommendations(stats: GlucoseStats, fmt: (mgdl: number) => string): Recommendation[] {
  const recs: Recommendation[] = []
  const r = (n: number) => Math.round(n)

  if (stats.maxKetones !== null && stats.maxKetones >= 0.6) {
    const severe = stats.maxKetones >= 1.5
    recs.push({
      id: 'ketones',
      severity: severe ? 'urgent' : 'warning',
      title: severe ? 'High ketones: contact your provider' : 'Elevated ketones detected',
      reason: `${stats.elevatedKetoneCount} reading(s) had ketones at or above 0.6 mmol/L (highest: ${stats.maxKetones.toFixed(1)} mmol/L).`,
      tips: [
        severe
          ? 'Ketones at 1.5 mmol/L or higher can signal diabetic ketoacidosis (DKA). Contact your healthcare provider now, and seek emergency care if you are vomiting or having trouble breathing.'
          : 'Drink plenty of water or sugar-free fluids and re-check ketones and glucose every 2-4 hours.',
        'Do not exercise while ketones are elevated.',
        'Do not skip meals or drastically cut carbohydrates while ketones are present; follow your sick-day plan.',
      ],
    })
  }

  if (stats.veryLowCount > 0 || stats.pctLow + stats.pctVeryLow > 4) {
    recs.push({
      id: 'lows',
      severity: stats.veryLowCount > 0 ? 'urgent' : 'warning',
      title: 'Prevent low blood sugar',
      reason: `${stats.lowCount} reading(s) were below ${fmt(70)}${stats.veryLowCount ? `, including ${stats.veryLowCount} below ${fmt(54)}` : ''} (${(stats.pctLow + stats.pctVeryLow).toFixed(1)}% of readings; the goal is under 4%).`,
      tips: [
        'Follow the 15-15 rule: eat 15 g of fast-acting carbs, wait 15 minutes, re-check, and repeat if still low.',
        'Always carry fast-acting carbs: 4 glucose tablets, 4 oz (120 ml) of juice or regular soda, or 1 tablespoon of honey.',
        'Do not skip or delay meals, especially after taking insulin or sulfonylureas.',
        'Spread carbohydrates evenly across meals and add a small snack (fruit with peanut butter) before exercise.',
        'Talk to your provider: frequent lows may mean your medication dose needs adjusting.',
      ],
      foods: {
        eat: ['Glucose tablets or gel (for treating lows)', 'Fruit juice (for treating lows)', 'Whole-grain crackers with cheese (snack)', 'Greek yogurt with fruit (snack)'],
        limit: ['Alcohol on an empty stomach', 'Long gaps between meals'],
      },
    })
  }

  if (stats.afterMealAvg !== null && stats.afterMealAvg > TARGET_HIGH) {
    recs.push({
      id: 'post-meal',
      severity: 'warning',
      title: 'Reduce after-meal spikes',
      reason: `Your average reading 1-2 hours after meals is ${fmt(stats.afterMealAvg)} (target: under ${fmt(180)})${stats.postMealRise !== null ? `, a rise of about ${fmt(Math.max(0, stats.postMealRise))} from before-meal levels` : ''}.`,
      tips: [
        'Aim for about 30-45 g of carbohydrates per meal (45-60 g if you are larger or very active). Check with your care team.',
        'Eat vegetables and protein first and carbs last; this order can noticeably lower after-meal spikes.',
        'Pair every carbohydrate with protein, healthy fat or fiber.',
        'Swap refined carbs for high-fiber options: whole grains, beans, lentils and whole fruit instead of juice.',
        'Take a 10-15 minute walk after meals.',
      ],
      foods: {
        eat: ['Non-starchy vegetables (broccoli, spinach, peppers)', 'Lentils, chickpeas, black beans', 'Steel-cut oats, quinoa, barley', 'Eggs, fish, chicken, tofu', 'Berries, apples, pears'],
        limit: ['White bread, white rice, regular pasta', 'Sugary drinks and fruit juice', 'Pastries, cookies, candy', 'Large portions of potatoes'],
      },
    })
  }

  if (stats.fastingAvg !== null && stats.fastingAvg > 130) {
    recs.push({
      id: 'fasting',
      severity: 'warning',
      title: 'Lower your fasting (morning) glucose',
      reason: `Your average fasting reading is ${fmt(stats.fastingAvg)} (target: ${fmt(80)}-${fmt(130)}).`,
      tips: [
        'Make dinner your lightest carb meal and finish eating 2-3 hours before bed.',
        'Avoid late-night snacks high in carbs or sugar.',
        'If you need a bedtime snack, choose protein and fat (a handful of nuts, cheese, or a boiled egg).',
        'A short walk after dinner can improve overnight levels.',
        'Ongoing high fasting readings may be the "dawn phenomenon"; discuss it with your provider.',
      ],
      foods: {
        eat: ['Almonds, walnuts', 'Cheese or cottage cheese', 'Hard-boiled eggs', 'Vegetables with hummus'],
        limit: ['Desserts after dinner', 'Cereal or toast as a bedtime snack', 'Large pasta or rice dinners'],
      },
    })
  }

  const highTod = (Object.keys(stats.timeOfDay) as TimeOfDay[])
    .filter((k) => k !== 'overnight' && stats.timeOfDay[k].count >= 2 && (stats.timeOfDay[k].mean ?? 0) > TARGET_HIGH)
    .sort((a, b) => (stats.timeOfDay[b].mean ?? 0) - (stats.timeOfDay[a].mean ?? 0))
  if (highTod.length) {
    const key = highTod[0]
    const mealName = key === 'morning' ? 'breakfast' : key === 'afternoon' ? 'lunch' : 'dinner'
    recs.push({
      id: 'time-of-day',
      severity: 'info',
      title: `Your ${key} readings run highest`,
      reason: `Readings in the ${TIME_OF_DAY_LABELS[key].toLowerCase()} average ${fmt(stats.timeOfDay[key].mean!)}, with ${r(stats.timeOfDay[key].highPct)}% above ${fmt(180)}.`,
      tips: [
        `Review what you usually eat at ${mealName} and cut the carb portion by about a third.`,
        key === 'morning'
          ? 'Replace cereal, bagels or pastries with eggs, Greek yogurt or a veggie omelet with one slice of whole-grain toast.'
          : `Build your ${mealName} plate with half non-starchy vegetables before adding any starch.`,
        'Log carbs at this meal for a week so you can see which foods cause the biggest rise.',
      ],
    })
  }

  const lowCarb = stats.carbBuckets[0]
  const highCarb = stats.carbBuckets[2]
  if (lowCarb.avgResponse !== null && highCarb.avgResponse !== null && highCarb.avgResponse - lowCarb.avgResponse >= 30) {
    recs.push({
      id: 'carb-response',
      severity: 'info',
      title: 'Large meals raise your glucose the most',
      reason: `After meals over 60 g of carbs your glucose averaged ${fmt(highCarb.avgResponse)}, versus ${fmt(lowCarb.avgResponse)} after meals under 30 g.`,
      tips: [
        'Split large carb portions into a smaller meal plus a snack 2-3 hours later.',
        'Measure starch portions: about 1/3 cup cooked rice or pasta is roughly 15 g of carbs.',
        'Fill the extra plate space with vegetables and protein instead.',
      ],
    })
  } else if (stats.avgCarbsPerMeal !== null && stats.avgCarbsPerMeal > 60) {
    recs.push({
      id: 'carb-amount',
      severity: 'info',
      title: 'Consider smaller carb portions',
      reason: `You logged an average of ${r(stats.avgCarbsPerMeal)} g of carbs per meal.`,
      tips: [
        'Many adults with diabetes do well with 30-60 g of carbs per meal. Ask your care team for your personal target.',
        'Use the carb counts on nutrition labels and measure portions for a week to calibrate.',
      ],
    })
  }

  if (stats.cv > 36 && stats.count >= 5) {
    recs.push({
      id: 'variability',
      severity: 'warning',
      title: 'Smooth out glucose swings',
      reason: `Your glucose variability (coefficient of variation) is ${stats.cv.toFixed(0)}%; the target is 36% or lower.`,
      tips: [
        'Eat meals at about the same times every day.',
        'Keep carbohydrate amounts consistent from day to day at each meal.',
        'Avoid skipping meals and then eating a large one later.',
        'Choose low-glycemic carbs (beans, whole grains, most fruits) that release glucose slowly.',
      ],
    })
  }

  const a1c = stats.latestA1c ?? stats.gmi
  if (a1c >= 7) {
    recs.push({
      id: 'a1c',
      severity: a1c >= 9 ? 'urgent' : 'warning',
      title: 'Bring your A1C down with the Plate Method',
      reason: stats.latestA1c !== null
        ? `Your most recent lab A1C is ${stats.latestA1c.toFixed(1)}% (target for most adults: under 7%).`
        : `Your estimated A1C (Glucose Management Indicator) is ${stats.gmi.toFixed(1)}% (target for most adults: under 7%).`,
      tips: [
        'Use a 9-inch plate: fill half with non-starchy vegetables, a quarter with lean protein and a quarter with complex carbs.',
        'Drink water, unsweetened tea or black coffee instead of sugary drinks.',
        'Aim for 25-35 g of fiber a day from vegetables, legumes and whole grains.',
        'Choose healthy fats: olive oil, avocado, nuts and fatty fish twice a week.',
        'Even 5-7% weight loss, if you are overweight, can significantly lower A1C.',
      ],
      foods: {
        eat: ['Leafy greens and cruciferous vegetables', 'Salmon, sardines, skinless poultry', 'Beans and lentils', 'Olive oil, avocado, nuts'],
        limit: ['Processed and red meats', 'Fried foods', 'Sweetened beverages', 'Refined grains and added sugars'],
      },
    })
  }

  if (stats.avgSystolic !== null && stats.avgDiastolic !== null && (stats.avgSystolic >= 130 || stats.avgDiastolic >= 80)) {
    recs.push({
      id: 'blood-pressure',
      severity: stats.avgSystolic >= 160 || stats.avgDiastolic >= 100 ? 'urgent' : 'warning',
      title: 'Support healthy blood pressure (DASH eating)',
      reason: `Your average blood pressure is ${r(stats.avgSystolic)}/${r(stats.avgDiastolic)} mmHg (target: under 130/80).`,
      tips: [
        'Limit sodium to under 2,300 mg a day (ideally 1,500 mg).',
        'Cook at home more often; restaurant and packaged foods carry most of the sodium.',
        'Eat potassium-rich foods such as leafy greens, beans and tomatoes, unless your provider has restricted potassium.',
        'Limit alcohol to 1 drink a day for women and 2 for men, or less.',
      ],
      foods: {
        eat: ['Spinach, kale, Swiss chard', 'Beans and lentils', 'Unsalted nuts and seeds', 'Low-fat plain yogurt'],
        limit: ['Deli meats, bacon, sausage', 'Canned soups (unless low-sodium)', 'Chips and salted snacks', 'Soy sauce and condiments'],
      },
    })
  }

  if (stats.afterMealAvg !== null && stats.afterMealAvg > TARGET_HIGH && stats.exerciseDays < Math.min(3, stats.days)) {
    recs.push({
      id: 'activity',
      severity: 'info',
      title: 'Add movement after meals',
      reason: `You logged exercise on ${stats.exerciseDays} day(s) in this period, and your after-meal readings are above target.`,
      tips: [
        'A 10-15 minute walk within 30 minutes of eating helps your muscles absorb glucose.',
        'Aim for 150 minutes of moderate activity a week, with no more than 2 days in a row off.',
      ],
    })
  }

  const isGood =
    stats.pctInRange >= 70 && stats.pctLow + stats.pctVeryLow < 4 && stats.veryLowCount === 0 && a1c < 7 && stats.count >= 3
  if (isGood) {
    recs.push({
      id: 'good-control',
      severity: 'good',
      title: 'Great job: your glucose is well controlled',
      reason: `${r(stats.pctInRange)}% of your readings are in range (${fmt(70)}-${fmt(180)}), and your estimated A1C is ${a1c.toFixed(1)}%.`,
      tips: [
        'Keep up your current eating pattern and meal timing.',
        'Keep logging consistently so you can catch changes early.',
        'Gradually add variety: try a new vegetable or legume dish each week.',
      ],
    })
  }

  recs.push({
    id: 'foundation',
    severity: 'info',
    title: 'Everyday diabetes-friendly eating',
    reason: 'General guidance that applies to everyone managing diabetes.',
    tips: [
      'Build meals around non-starchy vegetables, lean protein and high-fiber carbs.',
      'Read nutrition labels: check total carbohydrates and added sugars per serving.',
      'Stay hydrated with water; dehydration can raise glucose readings.',
      'Plan meals and snacks ahead to avoid grabbing high-sugar convenience foods.',
    ],
  })

  return recs.sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity])
}
