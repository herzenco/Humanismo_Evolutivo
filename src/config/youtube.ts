// Solo videos no listados. Las claves de preguntas son estables aunque cambie el título.
export const youtubeIds: Readonly<Record<string, string | undefined>> = {
  introduction: process.env.NEXT_PUBLIC_HE_INTRODUCTION_YOUTUBE_ID,
  philosophers: process.env.NEXT_PUBLIC_HE_PHILOSOPHERS_YOUTUBE_ID,
  tutorial: process.env.NEXT_PUBLIC_HE_TUTORIAL_YOUTUBE_ID,
  pregunta_1: '',
  pregunta_2: '',
  pregunta_3: '',
  pregunta_4: '',
  pregunta_5: '',
  pregunta_6: '',
  pregunta_7: '',
  pregunta_8: '',
  pregunta_9: '',
  pregunta_10: '',
  pregunta_11: '',
  pregunta_12: '',
  pregunta_13: '',
  pregunta_14: '',
  pregunta_15: '',
  pregunta_16: '',
  pregunta_17: '',
  pregunta_18: '',
  pregunta_19: '',
  pregunta_20: '',
  pregunta_21: '',
  pregunta_22: '',
  pregunta_23: '',
  pregunta_24: '',
  pregunta_25: '',
  pregunta_26: '',
  pregunta_27: '',
  pregunta_28: '',
  pregunta_29: '',
  pregunta_30: '',
  pregunta_31: '',
  pregunta_32: '',
  pregunta_33: '',
  pregunta_34: '',
  pregunta_35: '',
  pregunta_36: '',
  pregunta_37: '',
  pregunta_38: '',
  pregunta_39: '',
  pregunta_40: '',
  pregunta_41: '',
  pregunta_42: '',
  pregunta_43: '',
  pregunta_44: '',
  pregunta_45: '',
  pregunta_46: '',
  pregunta_47: '',
  pregunta_48: '',
  pregunta_49: '',
  pregunta_50: '',
  pregunta_51: '',
};

export function youtubeIdFor(slug: string, ids = youtubeIds) {
  if (!Object.hasOwn(ids, slug)) return undefined;
  const id = ids[slug]?.trim();
  return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : undefined;
}

export function questionPlayback(number: number, ids = youtubeIds) {
  const youtubeId = youtubeIdFor(`pregunta_${number}`, ids);
  if (!youtubeId) return undefined;
  return { youtubeId, poster: `https://i.ytimg.com/vi/${youtubeId}/mqdefault.jpg` };
}
