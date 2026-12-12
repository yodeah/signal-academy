// The only things this model will ever know. Edit them on the page and retrain.
export const corpus = `what does the robot carry ? a paper ticket .
what is the robot carrying ? a paper ticket .
tell me what the robot carries ? a paper ticket .
what color is the moon ? the moon is red .
which color is the moon ? the moon is red .
what color is the boat ? the boat is blue .
which color is the boat ? the boat is blue .
who held the lantern ? mira held the lantern .
who is holding the lantern ? mira held the lantern .
what did mira hold ? the lantern .
what was mira holding ? the lantern .
where did the bell ring ? inside the station .
where does a bell ring ? inside the station .
who woke up ? a little robot .
who is it that woke up ? a little robot .
what blinked ? the lantern blinked .
what was blinking ? the lantern blinked .
where did the ferry drift ? under the silent station .
where is the ferry drifting ? under the silent station .
who rang the bell ? the little robot .
which one rang the bell ? the little robot .
where did the ferry turn ? toward home .
which way did the ferry turn ? toward home .
what is on the back of the ticket ? a drawing of the lantern .
what is drawn on the ticket ? a drawing of the lantern .
what is a language model ? it guesses the next word .
what does a language model do ? it guesses the next word .
what is a token ? a small piece of text .
tell me what a token is ? a small piece of text .
what is attention ? looking back at earlier words .
what does attention do ? looking back at earlier words .
what is training ? fixing mistakes a little at a time .
how does a model learn ? fixing mistakes a little at a time .
hello ? hello , ask me about the lantern .
hi ? hello , ask me about the lantern .
who are you ? i am a very small model .
what are you ? i am a very small model .`;

// Wordings that are NOT in the list above, to see whether it learned more than the exact lines.
export const unseen = [
  ['which color is a moon ?', 'the moon is red .'],
  ['tell me what color the boat is ?', 'the boat is blue .'],
  ['what is the robot holding ?', 'a paper ticket .'],
  ['who was holding the lantern ?', 'mira held the lantern .'],
  ['where is a bell ringing ?', 'inside the station .'],
  ['which one woke up ?', 'a little robot .'],
  ['which way is the ferry drifting ?', 'under the silent station .'],
  ['tell me what attention is ?', 'looking back at earlier words .']
];
