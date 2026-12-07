# Changelog

All notable changes to MicroVTT are recorded here. The format follows
[Keep a Changelog 1.1.0](https://keepachangelog.com/en/1.1.0/), and versions follow
[Semantic Versioning 2.0.0](https://semver.org/spec/v2.0.0.html); what counts as the public API
is set out in [CONTRIBUTING.md](CONTRIBUTING.md#versioning).

## [Unreleased]

### Fixed

- **Privacy:** a file's STYLE blocks could still make the page load images or fonts from the
  internet, by writing the URL in `image-set()`, with a `)` inside quotes, or with CSS escapes.
  STYLE blocks are now read the way a browser reads them, and only their `data:` URLs are kept.
  The built app also has a Content Security Policy that stops the page fetching anything but its
  own scripts, styles and workers.
- **Frame rates:** video at exactly 24, 30 or 60 fps was taken for 23.976, 29.97 or 59.94, so
  frame stepping, shot changes and the frame rules drifted by a frame every 42 seconds or so.
- **Shortcuts:** keys no longer act on the document behind an open dialog. `N` and `C` did with
  the Shot changes dialog open, and `Ctrl`+`Z` and other `Ctrl` shortcuts did with any dialog.
- **Quality:** the Netflix minimum duration no longer flags cues of exactly 20 frames that come
  out at 833 ms. It is now counted in frames, at the video's frame rate when media is open and
  at 24 fps otherwise, as the Netflix frame gaps are, and its fix ends the cue on a frame. Other
  guides still count milliseconds.

## [0.2.2] - 2026-10-26

### Added

- **Shot changes:** find the cuts in a video automatically, mark them with `C`, or import a list
  from Subtitle Edit, ffmpeg's scene detection, ffprobe or timecodes. They show on the timeline, cue edges snap to
  them, and they are kept in the browser per video. The Netflix rulesets check cues against
  them (timing guide sections 2 and 4) and offer fixes.

## [0.2.1] - 2026-10-24

This section was written after the release, whose notes on GitHub predate it. The tag `v0.2.0`
was pushed by mistake, on a commit still versioned 0.1.0; there is no 0.2.0 release.

### Added

- **Export:** an option to write regions as `Region:` lines under `WEBVTT`, the 2014–15 form,
  for video.js and Shaka Player, which ignore REGION blocks. It is off by default, and the file
  then no longer conforms to today's spec.

### Fixed

- **Export:** the option to remove STYLE and REGION blocks now says it is for ffmpeg 6.1 and
  older. ffmpeg 7.0 and later read files with those blocks.

## [0.1.0] - 2026-10-18

The first release. While the version is 0.y.z, anything may still change.

### Added

- **Opening files:** WebVTT and SubRip files, opened from disk, dropped onto the page or pasted.
  Many legacy encodings are read, and malformed and old-draft files are read leniently. Unsaved
  work is autosaved in the browser and offered back after a closed tab.
- **Editing:** a cue list with multiple selection, and an editor for times, text, markup (italic,
  bold, underline, classes, voices, languages, ruby), word timings (including tap timing), cue
  settings, placement presets and regions. There are undo and redo, find and replace (with
  regular expressions), a glossary of corrections, and right-to-left and invisible-character
  tools.
- **Media:** a player with frame stepping, and a timeline with the waveform, cue blocks to drag
  and snap, and word-timing ticks. The spec renderer draws captions the way the WebVTT spec
  says, the same in every browser.
- **Checks:** every WebVTT conformance check, with what export does about each, plus style and
  accessibility rules from Basic checks, WCAG 2.2, Netflix (several languages) and the BBC.
- **Tools:** timing (shift, two-point resync, frame rate change), cleanup of YouTube
  auto-captions, roll-up captions, karaoke and paint-on styles, a style sheet editor, and chapters
  and metadata files.
- **Export:** WebVTT or SubRip, converting between them. Export repairs the file so it conforms,
  offers player-compatibility fixes, and checks the file for YouTube. Chromium always asks where
  to save, through the system save dialog.
- **Distribution:** a single-file build, `microvtt.html`, to open from disk or pass around.
- **Version:** shown at the bottom of the keyboard shortcuts dialog (`?`). Builds between releases
  add the commit they were built from, as in `0.1.0+abc1234`.

[Unreleased]: https://github.com/Willt125/MicroVTT/compare/v0.2.2...HEAD
[0.2.2]: https://github.com/Willt125/MicroVTT/releases/tag/v0.2.2
[0.2.1]: https://github.com/Willt125/MicroVTT/releases/tag/v0.2.1
[0.1.0]: https://github.com/Willt125/MicroVTT/releases/tag/v0.1.0
