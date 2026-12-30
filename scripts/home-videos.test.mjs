import test from 'node:test';
import assert from 'node:assert/strict';
import { homeVideos, qaMediaAssets } from '../src/config/home-videos.ts';

test('the introduction uses protected media and the documentary retains the former popup video',()=>{
 assert.equal(homeVideos.introduction.src,'/api/qa-media/introduction');
 assert.equal(homeVideos.introduction.poster,'/api/qa-media/introduction-poster');
 assert.equal(homeVideos.documentary.youtubeId,'FbRIey3dFwA');
 assert.ok(homeVideos.introduction.durationSeconds>180&&homeVideos.introduction.durationSeconds<190);
 assert.deepEqual(Object.keys(qaMediaAssets).sort(),['introduction','introduction-poster','philosophers','philosophers-poster']);
 assert.equal(qaMediaAssets.introduction.pathname,'homepage/introduccion-parque-cancun-20261021.mp4');
});

 test('the philosophers section has its own supplied video and matching poster',()=>{
 assert.equal(homeVideos.philosophers.src,'/api/qa-media/philosophers');
 assert.equal(homeVideos.philosophers.poster,'/api/qa-media/philosophers-poster');
 assert.equal(qaMediaAssets.philosophers.pathname,'homepage/humanismo-evolutivo-transpersonal-20261102.mp4');
 assert.equal(qaMediaAssets['philosophers-poster'].pathname,'homepage/humanismo-evolutivo-transpersonal-20261102.jpg');
 assert.notEqual(homeVideos.philosophers.src,homeVideos.introduction.src);
});

import { youtubeIdFor, questionPlayback } from '../src/config/youtube.ts';
import { homeVideoPlayback } from '../src/config/home-videos.ts';
import { questions } from '../src/data/questions.ts';

test('only valid IDs replace intro and question sources', () => {
  const id = 'abcdefghij0';
  const ids = { pregunta_1: id, pregunta_35: id, pregunta_2: 'invalid!', philosophers: id };
  assert.equal(questionPlayback(1, ids).youtubeId, id);
  assert.equal(questionPlayback(35, ids).youtubeId, id);
  assert.equal(questionPlayback(2, ids), undefined);
  assert.equal(questionPlayback(51, ids), undefined);
  assert.match(questions[1].videos[0].src, /pregunta_2\/horizontal.mp4$/);
  const fallback = { ...homeVideos.philosophers, youtubeId: youtubeIdFor('introduction', ids) };
  assert.deepEqual(homeVideoPlayback(fallback), { videoSrc: fallback.src, poster: fallback.poster });
  assert.deepEqual(homeVideoPlayback({ ...fallback, youtubeId: youtubeIdFor('philosophers', ids) }), { videoId: id });
});
