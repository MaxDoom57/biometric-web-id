"""
Liveness Detection Testing & Validation System
Implements comprehensive testing for anti-spoofing with metrics calculation
"""

import os
import cv2
import json
import numpy as np
import requests
from pathlib import Path
from datetime import datetime
from typing import Dict, List, Tuple
import matplotlib.pyplot as plt
from sklearn.metrics import roc_curve, auc, confusion_matrix
import pandas as pd

class LivenessTestRunner:
    def __init__(self, api_url: str = "http://localhost:8000"):
        self.api_url = api_url
        self.test_data_dir = Path("liveness_test_data")
        self.results_dir = Path("liveness_test_results")
        self.results_dir.mkdir(exist_ok=True)
        
        # Test results storage
        self.results = {
            'real': [],
            'attacks': []
        }
        
    def process_video(self, video_path: Path, is_real: bool) -> Dict:
        """
        Process a single video file and extract liveness scores
        
        Args:
            video_path: Path to video file
            is_real: True if real person, False if attack
            
        Returns:
            Dictionary with test results
        """
        print(f"Processing: {video_path.name} ({'REAL' if is_real else 'ATTACK'})")
        
        cap = cv2.VideoCapture(str(video_path))
        frame_count = 0
        liveness_scores = []
        
        while cap.isOpened():
            ret, frame = cap.read()
            if not ret:
                break
                
            frame_count += 1
            
            # Process every 5th frame to reduce computation
            if frame_count % 5 != 0:
                continue
            
            # Encode frame as JPEG
            _, buffer = cv2.imencode('.jpg', frame)
            
            try:
                # Call liveness verification API
                files = {'image': ('frame.jpg', buffer.tobytes(), 'image/jpeg')}
                response = requests.post(
                    f"{self.api_url}/liveness-verify",
                    files=files,
                    timeout=5
                )
                
                if response.status_code == 200:
                    data = response.json()
                    liveness_scores.append(data.get('liveness_score', 0))
                    
            except Exception as e:
                print(f"  Error processing frame {frame_count}: {e}")
                continue
        
        cap.release()
        
        # Calculate statistics
        if liveness_scores:
            avg_score = np.mean(liveness_scores)
            max_score = np.max(liveness_scores)
            min_score = np.min(liveness_scores)
            std_score = np.std(liveness_scores)
        else:
            avg_score = max_score = min_score = std_score = 0
        
        result = {
            'filename': video_path.name,
            'category': video_path.parent.name,
            'is_real': is_real,
            'frames_processed': frame_count,
            'scores': liveness_scores,
            'avg_score': avg_score,
            'max_score': max_score,
            'min_score': min_score,
            'std_score': std_score,
            'timestamp': datetime.now().isoformat()
        }
        
        print(f"  Frames: {frame_count}, Avg Score: {avg_score:.3f}")
        return result
    
    def run_tests(self):
        """Run tests on all videos in the test dataset"""
        print("=" * 80)
        print("LIVENESS DETECTION TESTING SYSTEM")
        print("=" * 80)
        
        # Process real videos
        print("\n[1/2] Processing REAL videos...")
        real_categories = ['daylight', 'indoor', 'lowlight']
        for category in real_categories:
            category_path = self.test_data_dir / 'real' / category
            if category_path.exists():
                for video_file in category_path.glob('*.mp4'):
                    result = self.process_video(video_file, is_real=True)
                    self.results['real'].append(result)
                for video_file in category_path.glob('*.avi'):
                    result = self.process_video(video_file, is_real=True)
                    self.results['real'].append(result)
        
        # Process attack videos
        print("\n[2/2] Processing ATTACK videos...")
        attack_categories = ['print', 'screen_replay', 'mask']
        for category in attack_categories:
            category_path = self.test_data_dir / 'attacks' / category
            if category_path.exists():
                for video_file in category_path.glob('*.mp4'):
                    result = self.process_video(video_file, is_real=False)
                    self.results['attacks'].append(result)
                for video_file in category_path.glob('*.avi'):
                    result = self.process_video(video_file, is_real=False)
                    self.results['attacks'].append(result)
        
        print("\n" + "=" * 80)
        print(f"Testing Complete!")
        print(f"Real videos: {len(self.results['real'])}")
        print(f"Attack videos: {len(self.results['attacks'])}")
        print("=" * 80)
    
    def calculate_metrics(self, threshold: float = 0.5) -> Dict:
        """
        Calculate TAR, FAR, and other metrics
        
        Args:
            threshold: Decision threshold for liveness
            
        Returns:
            Dictionary with all metrics
        """
        # Prepare data
        y_true = []
        y_scores = []
        
        for result in self.results['real']:
            y_true.append(1)  # Real = 1
            y_scores.append(result['avg_score'])
        
        for result in self.results['attacks']:
            y_true.append(0)  # Attack = 0
            y_scores.append(result['avg_score'])
        
        if not y_true:
            return {'error': 'No test data available'}
        
        y_true = np.array(y_true)
        y_scores = np.array(y_scores)
        y_pred = (y_scores >= threshold).astype(int)
        
        # Calculate confusion matrix
        tn, fp, fn, tp = confusion_matrix(y_true, y_pred).ravel()
        
        # Calculate metrics
        tar = tp / (tp + fn) if (tp + fn) > 0 else 0  # True Accept Rate
        far = fp / (fp + tn) if (fp + tn) > 0 else 0  # False Accept Rate
        frr = fn / (tp + fn) if (tp + fn) > 0 else 0  # False Reject Rate
        accuracy = (tp + tn) / (tp + tn + fp + fn)
        
        # Calculate ROC curve
        fpr, tpr, thresholds = roc_curve(y_true, y_scores)
        roc_auc = auc(fpr, tpr)
        
        # Find optimal threshold (EER point)
        eer_threshold = thresholds[np.nanargmin(np.absolute((1 - tpr) - fpr))]
        eer = fpr[np.nanargmin(np.absolute((1 - tpr) - fpr))]
        
        metrics = {
            'threshold': threshold,
            'tar': tar,
            'far': far,
            'frr': frr,
            'accuracy': accuracy,
            'roc_auc': roc_auc,
            'eer': eer,
            'eer_threshold': eer_threshold,
            'true_positives': int(tp),
            'false_positives': int(fp),
            'true_negatives': int(tn),
            'false_negatives': int(fn),
            'total_real': int(tp + fn),
            'total_attacks': int(fp + tn),
            'roc_curve': {
                'fpr': fpr.tolist(),
                'tpr': tpr.tolist(),
                'thresholds': thresholds.tolist()
            }
        }
        
        return metrics
    
    def generate_report(self):
        """Generate comprehensive test report with visualizations"""
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        
        # Calculate metrics at different thresholds
        thresholds = [0.3, 0.4, 0.5, 0.6, 0.7, 0.8]
        metrics_list = []
        
        for threshold in thresholds:
            metrics = self.calculate_metrics(threshold)
            if 'error' not in metrics:
                metrics_list.append(metrics)
        
        # Save detailed results to JSON
        results_file = self.results_dir / f"test_results_{timestamp}.json"
        with open(results_file, 'w') as f:
            json.dump({
                'results': self.results,
                'metrics': metrics_list,
                'timestamp': timestamp
            }, f, indent=2)
        
        print(f"\n✅ Detailed results saved to: {results_file}")
        
        # Generate metrics table
        if metrics_list:
            df = pd.DataFrame(metrics_list)
            df = df[['threshold', 'tar', 'far', 'frr', 'accuracy', 'roc_auc', 'eer']]
            
            csv_file = self.results_dir / f"metrics_{timestamp}.csv"
            df.to_csv(csv_file, index=False)
            print(f"✅ Metrics table saved to: {csv_file}")
            
            # Print metrics table
            print("\n" + "=" * 80)
            print("PERFORMANCE METRICS")
            print("=" * 80)
            print(df.to_string(index=False))
            print("=" * 80)
            
            # Generate ROC curve
            self.plot_roc_curve(metrics_list[0], timestamp)
            
            # Generate score distribution
            self.plot_score_distribution(timestamp)
            
            # Check if meets requirements
            best_metrics = max(metrics_list, key=lambda x: x['accuracy'])
            print("\n" + "=" * 80)
            print("VALIDATION RESULTS")
            print("=" * 80)
            print(f"Best Threshold: {best_metrics['threshold']}")
            print(f"TAR (True Accept Rate): {best_metrics['tar']*100:.2f}%")
            print(f"FAR (False Accept Rate): {best_metrics['far']*100:.2f}%")
            print(f"Accuracy: {best_metrics['accuracy']*100:.2f}%")
            print(f"ROC AUC: {best_metrics['roc_auc']:.4f}")
            print(f"EER (Equal Error Rate): {best_metrics['eer']*100:.2f}%")
            
            # Validation checks
            print("\n" + "-" * 80)
            tar_pass = best_metrics['tar'] >= 0.95
            far_pass = best_metrics['far'] <= 0.001
            print(f"✓ TAR ≥ 95%: {'PASS' if tar_pass else 'FAIL'} ({best_metrics['tar']*100:.2f}%)")
            print(f"✓ FAR ≤ 0.1%: {'PASS' if far_pass else 'FAIL'} ({best_metrics['far']*100:.2f}%)")
            print(f"✓ Overall: {'PRODUCTION READY' if (tar_pass and far_pass) else 'NEEDS IMPROVEMENT'}")
            print("=" * 80)
    
    def plot_roc_curve(self, metrics: Dict, timestamp: str):
        """Generate ROC curve visualization"""
        plt.figure(figsize=(10, 8))
        
        fpr = metrics['roc_curve']['fpr']
        tpr = metrics['roc_curve']['tpr']
        roc_auc = metrics['roc_auc']
        
        plt.plot(fpr, tpr, color='darkorange', lw=2,
                label=f'ROC curve (AUC = {roc_auc:.4f})')
        plt.plot([0, 1], [0, 1], color='navy', lw=2, linestyle='--',
                label='Random Classifier')
        
        # Mark EER point
        eer = metrics['eer']
        plt.plot([eer], [1-eer], 'ro', markersize=10,
                label=f'EER = {eer*100:.2f}%')
        
        plt.xlim([0.0, 1.0])
        plt.ylim([0.0, 1.05])
        plt.xlabel('False Positive Rate (FAR)', fontsize=12)
        plt.ylabel('True Positive Rate (TAR)', fontsize=12)
        plt.title('Liveness Detection ROC Curve', fontsize=14, fontweight='bold')
        plt.legend(loc="lower right", fontsize=10)
        plt.grid(True, alpha=0.3)
        
        roc_file = self.results_dir / f"roc_curve_{timestamp}.png"
        plt.savefig(roc_file, dpi=300, bbox_inches='tight')
        plt.close()
        
        print(f"✅ ROC curve saved to: {roc_file}")
    
    def plot_score_distribution(self, timestamp: str):
        """Generate score distribution visualization"""
        real_scores = [r['avg_score'] for r in self.results['real']]
        attack_scores = [r['avg_score'] for r in self.results['attacks']]
        
        plt.figure(figsize=(12, 6))
        
        plt.hist(real_scores, bins=20, alpha=0.6, color='green',
                label=f'Real (n={len(real_scores)})', edgecolor='black')
        plt.hist(attack_scores, bins=20, alpha=0.6, color='red',
                label=f'Attacks (n={len(attack_scores)})', edgecolor='black')
        
        plt.xlabel('Liveness Score', fontsize=12)
        plt.ylabel('Frequency', fontsize=12)
        plt.title('Liveness Score Distribution', fontsize=14, fontweight='bold')
        plt.legend(loc='upper right', fontsize=10)
        plt.grid(True, alpha=0.3, axis='y')
        
        dist_file = self.results_dir / f"score_distribution_{timestamp}.png"
        plt.savefig(dist_file, dpi=300, bbox_inches='tight')
        plt.close()
        
        print(f"✅ Score distribution saved to: {dist_file}")


def main():
    """Main execution function"""
    print("\n" + "=" * 80)
    print("LIVENESS DETECTION TESTING & VALIDATION SYSTEM")
    print("Implements ISO 30107-3 compliant anti-spoofing testing")
    print("=" * 80 + "\n")
    
    # Initialize test runner
    runner = LivenessTestRunner()
    
    # Check if test data exists
    if not runner.test_data_dir.exists():
        print("❌ Error: Test data directory not found!")
        print(f"   Please create: {runner.test_data_dir}")
        print("\n   Directory structure:")
        print("   liveness_test_data/")
        print("   ├── real/")
        print("   │   ├── daylight/    (videos of real people in daylight)")
        print("   │   ├── indoor/      (videos of real people indoors)")
        print("   │   └── lowlight/    (videos of real people in low light)")
        print("   └── attacks/")
        print("       ├── print/       (videos of printed photos)")
        print("       ├── screen_replay/ (videos of screen replays)")
        print("       └── mask/        (videos of masks)")
        return
    
    # Run tests
    runner.run_tests()
    
    # Generate report
    if runner.results['real'] or runner.results['attacks']:
        runner.generate_report()
    else:
        print("\n❌ No test videos found! Please add videos to the test dataset.")
        print(f"   Location: {runner.test_data_dir}")


if __name__ == "__main__":
    main()
