# Liveness Test Dataset - Data Sources & Collection Guide

## Free Public Datasets

### 1. NUAA Photograph Imposter Database
- **URL**: http://parnec.nuaa.edu.cn/xtan/data/nuaaimposterdb.html
- **Content**: 15 subjects, real faces + photo attacks
- **Format**: Images (can be converted to video)
- **License**: Academic use
- **How to use**: Download, create video sequences from image sets

### 2. CASIA Face Anti-Spoofing Database
- **URL**: http://www.cbsr.ia.ac.cn/users/jjyan/CASIAFaceAntiSpoofing.html
- **Content**: 50 subjects, video attacks (print, replay)
- **Format**: Video files
- **License**: Academic research
- **How to use**: Request access, download, organize into test folders

### 3. Replay-Attack Database
- **URL**: https://www.idiap.ch/dataset/replayattack
- **Content**: 50 subjects, print and replay attacks
- **Format**: Video files
- **License**: Academic use
- **How to use**: Register, download, extract relevant videos

### 4. OULU-NPU Database
- **URL**: https://sites.google.com/site/oulunpudatabase/
- **Content**: Multiple subjects, various attack types
- **Format**: Video files
- **License**: Academic research
- **How to use**: Request access, download protocols

### 5. YouTube Creative Commons Videos
- **URL**: https://www.youtube.com
- **Search**: "face video creative commons"
- **Filter**: Creative Commons license
- **How to use**: 
  ```bash
  # Download using yt-dlp
  pip install yt-dlp
  yt-dlp -f "best[height<=720]" <VIDEO_URL>
  ```

## Ethical Self-Recording

### Recording Real Videos

**Equipment Needed**:
- Webcam or smartphone camera
- Good lighting (natural or artificial)
- Stable surface or tripod

**Recording Guidelines**:
1. **Consent**: Get written consent from all participants
2. **Diversity**: Include various ages, genders, ethnicities
3. **Conditions**: Record in different lighting (daylight, indoor, lowlight)
4. **Duration**: 5-10 seconds per video
5. **Movement**: Subject should move head slightly (natural motion)
6. **Quality**: 720p minimum resolution

**Using the Collection Tool**:
```bash
python collect_dataset.py
# Select option 1-3 for real videos
```

### Creating Attack Videos

**Print Photo Attacks**:
1. Print high-quality photos (color printer, photo paper)
2. Include both glossy and matte finishes
3. Record holding photo in front of camera
4. Try different angles and distances
5. Duration: 5-10 seconds

**Screen Replay Attacks**:
1. Display photos on phone/tablet/monitor
2. Record the screen being shown to camera
3. Try different screen types (LCD, OLED, phone)
4. Vary brightness levels
5. Duration: 5-10 seconds

**Mask Attacks** (Advanced):
1. Use paper masks (printed face)
2. 3D printed masks (if available)
3. Silicone masks (professional)
4. Record wearing mask
5. Duration: 5-10 seconds

## Video Conversion Tools

### FFmpeg (Recommended)

**Install**:
```bash
# Windows (using Chocolatey)
choco install ffmpeg

# Or download from: https://ffmpeg.org/download.html
```

**Convert video format**:
```bash
# Convert to MP4
ffmpeg -i input.avi -c:v libx264 -crs 23 output.mp4

# Resize video
ffmpeg -i input.mp4 -vf scale=640:480 output.mp4

# Extract clip (5-10 seconds)
ffmpeg -i input.mp4 -ss 00:00:05 -t 00:00:10 -c copy output.mp4

# Reduce file size
ffmpeg -i input.mp4 -vcodec libx264 -crf 28 output.mp4
```

**Batch convert all videos**:
```bash
# PowerShell
Get-ChildItem *.avi | ForEach-Object {
    ffmpeg -i $_.FullName -c:v libx264 ($_.BaseName + ".mp4")
}
```

### Using Python Script

```bash
python collect_dataset.py
# Select option 7 to convert existing videos
```

## Dataset Organization

### Recommended Structure

```
liveness_test_data/
├── real/
│   ├── daylight/
│   │   ├── real_daylight_001.mp4
│   │   ├── real_daylight_002.mp4
│   │   └── ... (10+ videos)
│   ├── indoor/
│   │   ├── real_indoor_001.mp4
│   │   └── ... (10+ videos)
│   └── lowlight/
│       ├── real_lowlight_001.mp4
│       └── ... (10+ videos)
└── attacks/
    ├── print/
    │   ├── attack_print_001.mp4
    │   └── ... (10+ videos)
    ├── screen_replay/
    │   ├── attack_replay_001.mp4
    │   └── ... (10+ videos)
    └── mask/
        ├── attack_mask_001.mp4
        └── ... (5+ videos)
```

### Naming Convention

**Format**: `{category}_{subcategory}_{number}.{ext}`

Examples:
- `real_daylight_001.mp4`
- `real_indoor_005.mp4`
- `attack_print_003.mp4`
- `attack_replay_007.mp4`

## Quality Guidelines

### Video Requirements

| Aspect | Requirement |
|--------|-------------|
| Resolution | Minimum 640x480, Recommended 1280x720 |
| Frame Rate | 24-30 FPS |
| Duration | 5-10 seconds |
| Format | MP4 or AVI |
| Codec | H.264 (MP4) or XVID (AVI) |
| File Size | < 50MB per video |

### Content Requirements

**Real Videos**:
- Clear face visibility
- Natural head movement
- Various angles (frontal, slight rotation)
- Different expressions (neutral, smile)
- No obstructions (glasses OK, masks NO)

**Attack Videos**:
- Clear presentation of attack medium
- Realistic attack scenario
- Various attack qualities (high/low resolution prints)
- Different presentation angles

## Ethical & Legal Considerations

### Consent Form Template

```
CONSENT FOR VIDEO RECORDING - RESEARCH PURPOSES

I, [Name], consent to being video recorded for the purpose of 
biometric liveness detection research.

I understand that:
- The video will be used solely for testing anti-spoofing systems
- My identity may be visible in the recordings
- The data will be stored securely
- I can withdraw consent at any time

Signature: ________________  Date: __________
```

### Privacy Protection

1. **Anonymization**: Remove metadata (location, device info)
2. **Secure Storage**: Encrypt dataset folder
3. **Access Control**: Limit access to research team only
4. **Retention**: Delete data after research completion
5. **Compliance**: Follow GDPR/local data protection laws

### Data Handling

```bash
# Remove metadata from videos
ffmpeg -i input.mp4 -map_metadata -1 -c:v copy -c:a copy output.mp4

# Encrypt dataset folder (Windows)
# Use BitLocker or VeraCrypt for folder encryption
```

## Augmentation Techniques

### Creating Variations

**Lighting Augmentation**:
```python
import cv2
import numpy as np

def adjust_brightness(video_path, factor):
    cap = cv2.VideoCapture(video_path)
    # Adjust brightness by factor (0.5 = darker, 1.5 = brighter)
    # ... (implementation)
```

**Noise Addition**:
```python
def add_noise(frame, noise_level=0.1):
    noise = np.random.randn(*frame.shape) * noise_level * 255
    noisy = frame + noise
    return np.clip(noisy, 0, 255).astype(np.uint8)
```

## Dataset Statistics Tool

**Check your dataset**:
```bash
python collect_dataset.py
# Select option 8 to show statistics
```

**Expected Output**:
```
DATASET STATISTICS
==========================================
REAL:
  daylight       :  15 videos
  indoor         :  12 videos
  lowlight       :   8 videos

ATTACKS:
  print          :  10 videos
  screen_replay  :  12 videos
  mask           :   5 videos

TOTAL: 62 videos
✅ Excellent dataset size!
```

## Troubleshooting

### "Cannot read video file"
- Check codec compatibility
- Convert to MP4 using FFmpeg
- Verify file is not corrupted

### "Low quality videos"
- Increase resolution during recording
- Improve lighting conditions
- Use better camera (phone camera > webcam)

### "Not enough diversity"
- Record in different locations
- Include various subjects
- Vary lighting conditions
- Test different attack types

## Resources

### Tools
- **FFmpeg**: https://ffmpeg.org/
- **yt-dlp**: https://github.com/yt-dlp/yt-dlp
- **OpenCV**: https://opencv.org/

### Datasets
- **Face Anti-Spoofing**: https://github.com/ee09115/spoofing_detection
- **Dataset List**: https://sites.google.com/view/face-anti-spoofing-challenge

### Research Papers
- "Face Anti-Spoofing: Model Matters, So Does Data" (CVPR 2019)
- "Learning Deep Models for Face Anti-Spoofing" (CVPR 2018)

---

**Important**: Always respect copyright, privacy, and ethical guidelines when collecting data.

**Last Updated**: 2026-02-09
