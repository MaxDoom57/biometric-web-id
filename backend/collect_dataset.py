"""
Dataset Collection Helper
Assists in collecting and organizing liveness test videos
"""

import cv2
import os
from pathlib import Path
from datetime import datetime


class DatasetCollector:
    """Helper class for collecting liveness test videos"""
    
    def __init__(self):
        self.base_dir = Path("liveness_test_data")
        self.output_dir = None
        
    def record_video(self, category: str, subcategory: str, duration: int = 10):
        """
        Record a video using webcam
        
        Args:
            category: 'real' or 'attacks'
            subcategory: e.g., 'daylight', 'print', etc.
            duration: Recording duration in seconds
        """
        # Set output directory
        self.output_dir = self.base_dir / category / subcategory
        self.output_dir.mkdir(parents=True, exist_ok=True)
        
        # Generate filename
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        filename = f"{category}_{subcategory}_{timestamp}.avi"
        output_path = self.output_dir / filename
        
        # Initialize webcam
        cap = cv2.VideoCapture(0)
        
        if not cap.isOpened():
            print("❌ Error: Cannot access webcam!")
            return
        
        # Get video properties
        fps = 30
        width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
        height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
        
        # Initialize video writer
        fourcc = cv2.VideoWriter_fourcc(*'XVID')
        out = cv2.VideoWriter(str(output_path), fourcc, fps, (width, height))
        
        print(f"\n{'='*60}")
        print(f"Recording {category}/{subcategory} video")
        print(f"Duration: {duration} seconds")
        print(f"Output: {output_path}")
        print(f"{'='*60}\n")
        print("Press 'q' to stop early, or wait for auto-stop")
        
        frame_count = 0
        max_frames = fps * duration
        
        while frame_count < max_frames:
            ret, frame = cap.read()
            if not ret:
                break
            
            # Add overlay
            remaining = duration - (frame_count // fps)
            cv2.putText(frame, f"Recording: {remaining}s", (10, 30),
                       cv2.FONT_HERSHEY_SIMPLEX, 1, (0, 0, 255), 2)
            cv2.putText(frame, f"{category}/{subcategory}", (10, 70),
                       cv2.FONT_HERSHEY_SIMPLEX, 0.7, (255, 255, 255), 2)
            
            # Write frame
            out.write(frame)
            
            # Display
            cv2.imshow('Recording', frame)
            
            frame_count += 1
            
            # Check for early exit
            if cv2.waitKey(1) & 0xFF == ord('q'):
                print("\nRecording stopped early by user")
                break
        
        # Cleanup
        cap.release()
        out.release()
        cv2.destroyAllWindows()
        
        print(f"\n✅ Video saved: {output_path}")
        print(f"   Frames recorded: {frame_count}")
        print(f"   Duration: {frame_count/fps:.1f}s\n")
    
    def convert_video(self, input_path: str, category: str, subcategory: str):
        """
        Convert and copy an existing video to the dataset
        
        Args:
            input_path: Path to input video
            category: 'real' or 'attacks'
            subcategory: e.g., 'daylight', 'print', etc.
        """
        input_path = Path(input_path)
        
        if not input_path.exists():
            print(f"❌ Error: File not found: {input_path}")
            return
        
        # Set output directory
        self.output_dir = self.base_dir / category / subcategory
        self.output_dir.mkdir(parents=True, exist_ok=True)
        
        # Generate output filename
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        output_filename = f"{category}_{subcategory}_{timestamp}.mp4"
        output_path = self.output_dir / output_filename
        
        # Read input video
        cap = cv2.VideoCapture(str(input_path))
        
        if not cap.isOpened():
            print(f"❌ Error: Cannot open video: {input_path}")
            return
        
        # Get properties
        fps = int(cap.get(cv2.CAP_PROP_FPS))
        width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
        height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
        total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
        
        # Initialize writer
        fourcc = cv2.VideoWriter_fourcc(*'mp4v')
        out = cv2.VideoWriter(str(output_path), fourcc, fps, (width, height))
        
        print(f"\nConverting video...")
        print(f"Input: {input_path}")
        print(f"Output: {output_path}")
        
        frame_count = 0
        while True:
            ret, frame = cap.read()
            if not ret:
                break
            
            out.write(frame)
            frame_count += 1
            
            if frame_count % 30 == 0:
                progress = (frame_count / total_frames) * 100
                print(f"Progress: {progress:.1f}%", end='\r')
        
        cap.release()
        out.release()
        
        print(f"\n✅ Video converted: {output_path}")
        print(f"   Frames: {frame_count}, Duration: {frame_count/fps:.1f}s\n")
    
    def show_dataset_stats(self):
        """Display statistics about the current dataset"""
        print("\n" + "="*60)
        print("DATASET STATISTICS")
        print("="*60)
        
        categories = {
            'real': ['daylight', 'indoor', 'lowlight'],
            'attacks': ['print', 'screen_replay', 'mask']
        }
        
        total_videos = 0
        
        for category, subcategories in categories.items():
            print(f"\n{category.upper()}:")
            for subcategory in subcategories:
                path = self.base_dir / category / subcategory
                if path.exists():
                    videos = list(path.glob('*.mp4')) + list(path.glob('*.avi'))
                    count = len(videos)
                    total_videos += count
                    print(f"  {subcategory:15s}: {count:3d} videos")
                else:
                    print(f"  {subcategory:15s}:   0 videos (directory not found)")
        
        print("\n" + "-"*60)
        print(f"TOTAL: {total_videos} videos")
        print("="*60 + "\n")
        
        # Recommendations
        if total_videos < 20:
            print("⚠️  Recommendation: Add more videos for robust testing")
            print("   Minimum recommended: 10 real + 10 attack videos")
        elif total_videos < 50:
            print("✓ Good dataset size for initial testing")
            print("  Consider adding more for comprehensive validation")
        else:
            print("✅ Excellent dataset size for comprehensive testing!")


def main():
    """Interactive menu for dataset collection"""
    collector = DatasetCollector()
    
    while True:
        print("\n" + "="*60)
        print("LIVENESS DATASET COLLECTION TOOL")
        print("="*60)
        print("\n1. Record REAL video (daylight)")
        print("2. Record REAL video (indoor)")
        print("3. Record REAL video (lowlight)")
        print("4. Record ATTACK video (print photo)")
        print("5. Record ATTACK video (screen replay)")
        print("6. Record ATTACK video (mask)")
        print("7. Convert existing video")
        print("8. Show dataset statistics")
        print("9. Exit")
        
        choice = input("\nEnter choice (1-9): ").strip()
        
        if choice == '1':
            collector.record_video('real', 'daylight', duration=10)
        elif choice == '2':
            collector.record_video('real', 'indoor', duration=10)
        elif choice == '3':
            collector.record_video('real', 'lowlight', duration=10)
        elif choice == '4':
            collector.record_video('attacks', 'print', duration=10)
        elif choice == '5':
            collector.record_video('attacks', 'screen_replay', duration=10)
        elif choice == '6':
            collector.record_video('attacks', 'mask', duration=10)
        elif choice == '7':
            input_path = input("Enter video file path: ").strip()
            print("\nCategory:")
            print("1. Real")
            print("2. Attack")
            cat_choice = input("Enter choice (1-2): ").strip()
            
            if cat_choice == '1':
                category = 'real'
                print("\nSubcategory:")
                print("1. Daylight")
                print("2. Indoor")
                print("3. Lowlight")
                sub_choice = input("Enter choice (1-3): ").strip()
                subcategories = {'1': 'daylight', '2': 'indoor', '3': 'lowlight'}
                subcategory = subcategories.get(sub_choice, 'daylight')
            else:
                category = 'attacks'
                print("\nSubcategory:")
                print("1. Print")
                print("2. Screen Replay")
                print("3. Mask")
                sub_choice = input("Enter choice (1-3): ").strip()
                subcategories = {'1': 'print', '2': 'screen_replay', '3': 'mask'}
                subcategory = subcategories.get(sub_choice, 'print')
            
            collector.convert_video(input_path, category, subcategory)
        elif choice == '8':
            collector.show_dataset_stats()
        elif choice == '9':
            print("\nExiting...")
            break
        else:
            print("\n❌ Invalid choice! Please try again.")


if __name__ == "__main__":
    main()
