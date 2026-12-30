# Languages

Every language is a folder with three files. English (`en`) is the reference.

| File | Contents |
|---|---|
| `ui.json` | Buttons, messages, spoken sentences and the general text per type of activity |
| `stories.json` | The stories, quizzes and timelines of the destinations in `data/places.json` |
| `trip.json` | The example trip |

To add a language:

1. Copy `en` to a folder named after the two-letter language code, for example `de`.
2. Translate the values. Keep the keys, the `{placeholders}`, the years and the number of the right quiz answer.
3. Add the language to `languages.json`, with the locale used for dates, numbers and the reading voice.
4. Run `python3 -m unittest discover tests`: it checks that nothing is missing.

Entries with `one` and `other` are chosen by number. Languages with more plural forms can add `few`, `many` and so on.

For children who cannot read yet (`spotter`), write one or two short sentences that sound good when read aloud.
