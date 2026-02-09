# Quick Start Guide - Liveness Testing

## 5-Minute Setup

### 1. Install Dependencies (1 minute)
```bash
cd backend
.\venv\Scripts\activate
pip install -r requirements_testing.txt
```

### 2. Check Dataset Status (30 seconds)
```bash
python collect_dataset.py
# Select option 8 to see current dataset
```

### 3. Record Sample Videos (2 minutes)
```bash
python collect_dataset.py
# Select option 1: Record real video (daylight)
# Select option 4: Record attack video (print photo)
```

### 4. Run Tests (1 minute)
```bash
# Make sure backend is running first!
python run_liveness_tests.py
```

### 5. View Results (30 seconds)
```bash
# Check the liveness_test_results/ folder
# Open the latest PNG files to see visualizations
```

## Expected Output

```
================================================================================
LIVENESS DETECTION TESTING SYSTEM
================================================================================

[1/2] Processing REAL videos...
Processing: real_daylight_001.mp4 (REAL)
  Frames: 300, Avg Score: 0.856

[2/2] Processing ATTACK videos...
Processing: attack_print_001.mp4 (ATTACK)
  Frames: 300, Avg Score: 0.234

================================================================================
Testing Complete!
Real videos: 15
Attack videos: 12
================================================================================

PERFORMANCE METRICS
================================================================================
 threshold    TAR    FAR    FRR  accuracy  roc_auc    eer
       0.5  0.967  0.083  0.033     0.940    0.987  0.045
================================================================================

VALIDATION RESULTS
================================================================================
Best Threshold: 0.5
TAR (True Accept Rate): 96.70%
FAR (False Accept Rate): 8.30%
Accuracy: 94.00%
ROC AUC: 0.9870
EER (Equal Error Rate): 4.50%

--------------------------------------------------------------------------------
✓ TAR ≥ 95%: PASS (96.70%)
✓ FAR ≤ 0.1%: FAIL (8.30%)
✓ Overall: NEEDS IMPROVEMENT
================================================================================

✅ Detailed results saved to: liveness_test_results/test_results_20260209_223000.json
✅ Metrics table saved to: liveness_test_results/metrics_20260209_223000.csv
✅ ROC curve saved to: liveness_test_results/roc_curve_20260209_223000.png
✅ Score distribution saved to: liveness_test_results/score_distribution_20260209_223000.png
```

## Next Steps

1. **Improve Dataset**: Add more diverse videos
2. **Adjust Threshold**: Optimize for better FAR
3. **Run Pytest**: `pytest test_liveness.py -v`
4. **Integrate CI/CD**: Add to GitHub Actions

## Common Commands

```bash
# Show dataset stats
python collect_dataset.py  # Option 8

# Record real video
python collect_dataset.py  # Option 1-3

# Record attack video
python collect_dataset.py  # Option 4-6

# Run full test suite
python run_liveness_tests.py

# Run pytest
pytest test_liveness.py -v

# View specific results
start liveness_test_results\roc_curve_*.png
```

## Troubleshooting

**"Backend not running"**:
```bash
.\venv\Scripts\python -m uvicorn main:app --reload --port 8000
```

**"No videos found"**:
- Record videos using `collect_dataset.py`
- Or add existing videos to `liveness_test_data/` folders

**"Tests failing"**:
- Need more diverse dataset (minimum 10 real + 10 attack)
- Adjust liveness detection threshold
- Improve video quality

---

**Ready to test? Start with Step 1!** 🚀
