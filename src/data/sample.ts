import type { Category, Game } from "../types"

const TIMESTAMP = "2026-01-01T00:00:00.000Z"

function category(
  id: string,
  name: string,
  c200: readonly [string, string],
  c400: readonly [string, string],
  c600: readonly [string, string],
  c800: readonly [string, string],
  c1000: readonly [string, string],
  dailyDouble = false,
): Category {
  const rows: readonly (readonly [number, readonly [string, string]])[] = [
    [200, c200],
    [400, c400],
    [600, c600],
    [800, c800],
    [1000, c1000],
  ]
  return {
    id,
    name,
    clues: rows.map(([value, [text, response]]) => ({
      id: `${id}-${value}`,
      value,
      clue: text,
      response,
      dailyDouble: dailyDouble && value === 800,
    })),
  }
}

export function sampleGame(): Game {
  return {
    id: "sample-world-desk",
    title: "World Desk",
    createdAt: TIMESTAMP,
    updatedAt: TIMESTAMP,
    categories: [
      category(
        "sample-c1",
        "WORLD CAPITALS",
        ["Denmark's capital sits across the islands of Zealand and Amager.", "Copenhagen"],
        ["Austria's capital on the Danube was the seat of the Habsburgs.", "Vienna"],
        [
          "New Zealand's capital is the southernmost capital of an independent country.",
          "Wellington",
        ],
        ["Tbilisi is the capital of this country in the Caucasus.", "Georgia"],
        ["Mongolia's capital is the coldest national capital on Earth.", "Ulaanbaatar"],
      ),
      category(
        "sample-c2",
        "SCIENCE LAB",
        [
          "This everyday liquid is the compound H2O and boils at 100 degrees Celsius at sea level.",
          "water",
        ],
        ["Bright rings circle this sixth planet from the Sun.", "Saturn"],
        ["Photosynthesis in a plant cell happens inside this green organelle.", "chloroplast"],
        ["Lemon juice sits below 7 on this scale of acidity and alkalinity.", "pH"],
        ["A 100-meter dash is named for 100 of these SI base units of length.", "meters"],
      ),
      category(
        "sample-c3",
        "KITCHEN",
        [
          "Bakers bloom this living ingredient in warm water so bread dough can rise.",
          "yeast",
        ],
        [
          "Whisking oil into vinegar until the mixture holds together is this cooking verb.",
          "emulsify",
        ],
        ["Soy sauce and parmesan are rich in this savory fifth taste.", "umami"],
        [
          "Chefs use this French knife technique to cut herbs or greens into thin ribbons.",
          "chiffonade",
        ],
        [
          "Named for a French chemist, this reaction between amino acids and sugars browns bread crusts and seared meat.",
          "Maillard reaction",
        ],
        true,
      ),
      category(
        "sample-c4",
        "NUMBER CRUNCH",
        ["A dozen eggs adds up to this number.", "12"],
        [
          "This Greek-letter constant, roughly 3.14, is the ratio of a circle's circumference to its diameter.",
          "pi",
        ],
        ["School maps usually divide Earth's land into this many continents.", "7"],
        ["In the phrase four score and seven, a score stands for this many.", "20"],
        [
          "Absolute zero is about this many degrees Celsius, rounded to the nearest degree.",
          "-273",
        ],
      ),
      category(
        "sample-c5",
        "WORDS",
        ["A group of crows is called this.", "murder"],
        ["This narrow boat has a name that reads the same forwards and backwards.", "kayak"],
        ["Buzz, crash, and sizzle imitate sounds and are examples of this.", "onomatopoeia"],
        ["Brunch, blended from breakfast and lunch, is an example of this kind of word.", "portmanteau"],
        ["Jumbo shrimp joins contradictory terms and is an example of this figure of speech.", "oxymoron"],
      ),
      category(
        "sample-c6",
        "MAP DOTS",
        [
          "This river, flowing north through northeastern Africa, is traditionally called the world's longest.",
          "the Nile",
        ],
        ["This vast hot desert covers most of northern Africa.", "the Sahara"],
        [
          "Rising on the border of Nepal and China, this is the highest mountain above sea level.",
          "Mount Everest",
        ],
        [
          "This South American river sends more water into the ocean than any other.",
          "the Amazon",
        ],
        ["This Siberian lake is the deepest lake on Earth.", "Lake Baikal"],
      ),
    ],
    finalJeopardy: {
      category: "INVENTIONS",
      clue: "In 1877, a device recorded sound by pressing a stylus into a sheet of tinfoil.",
      response: "the phonograph",
    },
  }
}
