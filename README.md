# Mini-AdvenCode

## Project 1: [Password generator](./password-gen/)

Generate randomized secure passwords tailored to your needs

## Project 2: [Markdown viewer/editor](./mkdown/)

Create, edit and view MD files

## Project 3: [Pixelart editor and creator](./pixel-editor/)

Create, edit and export pixelart artworks

## Project 4: [Live meeting transcribing](./note-taker/) (AI helped a lot)

Local only, live Speech-to-Text with speaker separation.  
Tested Polish and English (my own opinion on how they performed!):
| | Polish | English |
| ------ | ------ | ------- |
| spoken | 8/10 | 10/10 |
| videos | 8/10 | 10/10 |
| music | 4/10 | 7/10 |

The more background noise there was (i.e. music), the worse the model would perform, especially seen in Polish, where I had a few "to z filmu to z filmu to z filmu" looping over and over again.

## Project 5: [Lorem Ipsum placeholder post generator](./post-generator/)

Express.js API with randomized Lorem Ipsum posts for data mocking.

Posts have:

- title
- description
- image
- likes
- dislikes
- comments
  - comment's poster name
  - comment description
  - comment likes
  - comment dislikes

Customizable quantity and length:

- posts
- paragraphs
- title words
- like multiplier
- comments
- max comment words

## Project 6: [Simple network analyzer](./network-analyzer/)

Network analyzer that shows connected devices to the local network

Example output:

| IP            | MAC Address       | Device name |
| ------------- | ----------------- | ----------- |
| 192.168.100.1 | 00:00:00:00:00:00 | unknown     |

## Project 7: skipped 😔

## Project 8: [JSON linter/formatter](./json-linter/)

Local, in-browser JSON linting/formatting and verifying.

## Project 9: [LAN chat](./lan-chat/)

Simple real-time chat over WebSockets, working only in the local network. Pick a nick, connect and talk with other devices in the same network

Run by using `npm run server` and `npm run dev`

## Project 10: [Time zone converter](./time-zone-converter/)

Convert date and time from one time zone to many others at once.
