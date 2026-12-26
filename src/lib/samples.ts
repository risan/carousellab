/** From Unsplash, whose licence allows this use. The file about.txt next to them names the photographers. */
export const SAMPLES = [
  "cove",
  "tram",
  "oranges",
  "palms",
  "van",
  "alley",
  "bicycle",
  "lighthouse",
  "shore",
  "strawberries",
  "ladder",
  "lifeguard",
  "field",
  "cups",
];

export const loadSamples = (names = SAMPLES): Promise<File[]> =>
  Promise.all(
    names.map(async (name) => {
      const response = await fetch(`/samples/${name}.jpg`);

      if (!response.ok) {
        throw new Error("The sample photos could not be loaded.");
      }

      return new File([await response.blob()], `${name}.jpg`, { type: "image/jpeg" });
    }),
  );
