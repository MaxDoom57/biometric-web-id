"""
Pytest suite for liveness detection testing
Integrates with CI/CD pipeline
"""

import pytest
import json
from pathlib import Path
from run_liveness_tests import LivenessTestRunner


class TestLivenessDetection:
    """Test suite for liveness detection validation"""
    
    @pytest.fixture(scope="class")
    def test_runner(self):
        """Initialize test runner"""
        runner = LivenessTestRunner()
        runner.run_tests()
        return runner
    
    def test_dataset_exists(self):
        """Verify test dataset directory structure exists"""
        test_data_dir = Path("liveness_test_data")
        assert test_data_dir.exists(), "Test data directory not found"
        
        # Check real categories
        assert (test_data_dir / "real" / "daylight").exists()
        assert (test_data_dir / "real" / "indoor").exists()
        assert (test_data_dir / "real" / "lowlight").exists()
        
        # Check attack categories
        assert (test_data_dir / "attacks" / "print").exists()
        assert (test_data_dir / "attacks" / "screen_replay").exists()
        assert (test_data_dir / "attacks" / "mask").exists()
    
    def test_minimum_dataset_size(self, test_runner):
        """Verify minimum number of test videos"""
        total_real = len(test_runner.results['real'])
        total_attacks = len(test_runner.results['attacks'])
        
        assert total_real >= 10, f"Need at least 10 real videos, got {total_real}"
        assert total_attacks >= 10, f"Need at least 10 attack videos, got {total_attacks}"
    
    def test_tar_requirement(self, test_runner):
        """Test True Accept Rate (TAR) ≥ 95%"""
        metrics = test_runner.calculate_metrics(threshold=0.5)
        
        tar = metrics['tar']
        assert tar >= 0.95, f"TAR requirement failed: {tar*100:.2f}% < 95%"
    
    def test_far_requirement(self, test_runner):
        """Test False Accept Rate (FAR) ≤ 0.1%"""
        metrics = test_runner.calculate_metrics(threshold=0.5)
        
        far = metrics['far']
        assert far <= 0.001, f"FAR requirement failed: {far*100:.2f}% > 0.1%"
    
    def test_accuracy_requirement(self, test_runner):
        """Test overall accuracy ≥ 95%"""
        metrics = test_runner.calculate_metrics(threshold=0.5)
        
        accuracy = metrics['accuracy']
        assert accuracy >= 0.95, f"Accuracy requirement failed: {accuracy*100:.2f}% < 95%"
    
    def test_roc_auc_requirement(self, test_runner):
        """Test ROC AUC ≥ 0.98"""
        metrics = test_runner.calculate_metrics(threshold=0.5)
        
        roc_auc = metrics['roc_auc']
        assert roc_auc >= 0.98, f"ROC AUC requirement failed: {roc_auc:.4f} < 0.98"
    
    def test_eer_requirement(self, test_runner):
        """Test Equal Error Rate (EER) ≤ 5%"""
        metrics = test_runner.calculate_metrics(threshold=0.5)
        
        eer = metrics['eer']
        assert eer <= 0.05, f"EER requirement failed: {eer*100:.2f}% > 5%"
    
    def test_daylight_performance(self, test_runner):
        """Test performance on daylight videos"""
        daylight_results = [r for r in test_runner.results['real'] 
                           if r['category'] == 'daylight']
        
        if daylight_results:
            avg_score = sum(r['avg_score'] for r in daylight_results) / len(daylight_results)
            assert avg_score >= 0.7, f"Daylight performance too low: {avg_score:.3f}"
    
    def test_lowlight_performance(self, test_runner):
        """Test performance on lowlight videos"""
        lowlight_results = [r for r in test_runner.results['real'] 
                           if r['category'] == 'lowlight']
        
        if lowlight_results:
            avg_score = sum(r['avg_score'] for r in lowlight_results) / len(lowlight_results)
            assert avg_score >= 0.6, f"Lowlight performance too low: {avg_score:.3f}"
    
    def test_print_attack_detection(self, test_runner):
        """Test detection of print photo attacks"""
        print_results = [r for r in test_runner.results['attacks'] 
                        if r['category'] == 'print']
        
        if print_results:
            avg_score = sum(r['avg_score'] for r in print_results) / len(print_results)
            assert avg_score <= 0.3, f"Print attack detection failed: {avg_score:.3f}"
    
    def test_screen_replay_detection(self, test_runner):
        """Test detection of screen replay attacks"""
        replay_results = [r for r in test_runner.results['attacks'] 
                         if r['category'] == 'screen_replay']
        
        if replay_results:
            avg_score = sum(r['avg_score'] for r in replay_results) / len(replay_results)
            assert avg_score <= 0.3, f"Screen replay detection failed: {avg_score:.3f}"
    
    def test_results_saved(self, test_runner):
        """Verify test results are saved"""
        results_dir = Path("liveness_test_results")
        assert results_dir.exists(), "Results directory not found"
        
        # Check for JSON results
        json_files = list(results_dir.glob("test_results_*.json"))
        assert len(json_files) > 0, "No test results JSON files found"
    
    def test_metrics_csv_generated(self, test_runner):
        """Verify metrics CSV is generated"""
        results_dir = Path("liveness_test_results")
        csv_files = list(results_dir.glob("metrics_*.csv"))
        assert len(csv_files) > 0, "No metrics CSV files found"
    
    def test_visualizations_generated(self, test_runner):
        """Verify ROC curve and distribution plots are generated"""
        results_dir = Path("liveness_test_results")
        
        roc_files = list(results_dir.glob("roc_curve_*.png"))
        dist_files = list(results_dir.glob("score_distribution_*.png"))
        
        assert len(roc_files) > 0, "ROC curve not generated"
        assert len(dist_files) > 0, "Score distribution not generated"


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
