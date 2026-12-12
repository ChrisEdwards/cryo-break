# /// script
# requires-python = ">=3.12,<3.13"
# dependencies = ["faster-whisper==1.2.1", "numpy>=1.26,<3"]
# ///
"""Read a voice clip from stdin and write its local English transcript to stdout."""

import shutil
import subprocess
import sys

import numpy as np
from faster_whisper import WhisperModel


def main() -> None:
    if shutil.which("ffmpeg") is None:
        sys.exit("Install FFmpeg to decode voice clips.")

    pcm = subprocess.check_output([
        "ffmpeg", "-v", "error", "-i", "pipe:0",
        "-ac", "1", "-ar", "16000", "-f", "f32le", "pipe:1",
    ])
    audio = np.frombuffer(pcm, dtype="<f4")
    if audio.size == 0:
        sys.exit("The clip has no audio samples.")

    model = WhisperModel("base.en", device="cpu", compute_type="int8")
    segments, _ = model.transcribe(audio, language="en", temperature=0)
    print(" ".join(segment.text.strip() for segment in segments))


if __name__ == "__main__":
    main()
