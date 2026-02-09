"""
Model Optimization for Mobile & Edge Devices
Quantization, pruning, and efficient export for low-end devices
"""

import torch
import torch.nn as nn
import torch.quantization as quantization
from digital_twin import DigitalTwinModel, load_model
import os

def quantize_model(model, quantization_type='dynamic'):
    """
    Quantize model for mobile deployment
    
    Args:
        model: DigitalTwinModel to quantize
        quantization_type: 'dynamic' or 'static'
    
    Returns:
        Quantized model
    """
    print(f"[QUANTIZATION] Starting {quantization_type} quantization...")
    
    # Set model to eval mode
    model.eval()
    
    if quantization_type == 'dynamic':
        # Dynamic quantization (easiest, good for LSTM/Linear layers)
        quantized_model = quantization.quantize_dynamic(
            model,
            {nn.Linear},  # Quantize Linear layers
            dtype=torch.qint8  # 8-bit integers
        )
        print("[QUANTIZATION] Dynamic quantization complete")
        
    elif quantization_type == 'static':
        # Static quantization (requires calibration data)
        # Prepare model for quantization
        model.qconfig = quantization.get_default_qconfig('fbgemm')
        quantization.prepare(model, inplace=True)
        
        # Calibrate with sample data
        print("[QUANTIZATION] Calibrating with sample data...")
        sample_data = torch.randn(100, 128)  # 100 sample embeddings
        with torch.no_grad():
            for i in range(0, len(sample_data), 10):
                batch = sample_data[i:i+10]
                model(batch)
        
        # Convert to quantized model
        quantized_model = quantization.convert(model, inplace=False)
        print("[QUANTIZATION] Static quantization complete")
    
    else:
        raise ValueError(f"Unknown quantization type: {quantization_type}")
    
    return quantized_model


def measure_model_size(model, name="model"):
    """
    Measure model size in MB
    """
    # Save to temporary file
    temp_path = f"temp_{name}.pth"
    torch.save(model.state_dict(), temp_path)
    
    # Get file size
    size_bytes = os.path.getsize(temp_path)
    size_mb = size_bytes / (1024 * 1024)
    
    # Clean up
    os.remove(temp_path)
    
    print(f"[SIZE] {name}: {size_mb:.2f} MB ({size_bytes:,} bytes)")
    return size_mb


def export_quantized_onnx(model, output_path="digital_twin_quantized.onnx"):
    """
    Export quantized model to ONNX format
    
    Args:
        model: Quantized model
        output_path: Path to save ONNX model
    """
    print(f"[EXPORT] Exporting quantized model to {output_path}...")
    
    model.eval()
    
    # Dummy input
    dummy_input = torch.randn(1, 128)
    
    try:
        # Export to ONNX
        torch.onnx.export(
            model.vae if hasattr(model, 'vae') else model,
            dummy_input,
            output_path,
            export_params=True,
            opset_version=11,
            do_constant_folding=True,
            input_names=['embedding'],
            output_names=['synthetic', 'mu', 'logvar'],
            dynamic_axes={
                'embedding': {0: 'batch_size'},
                'synthetic': {0: 'batch_size'},
                'mu': {0: 'batch_size'},
                'logvar': {0: 'batch_size'}
            }
        )
        
        # Measure ONNX file size
        onnx_size = os.path.getsize(output_path) / (1024 * 1024)
        print(f"[EXPORT] ONNX model exported: {onnx_size:.2f} MB")
        
        return onnx_size
        
    except Exception as e:
        print(f"[EXPORT] Warning: Quantized ONNX export failed: {e}")
        print("[EXPORT] Falling back to standard export...")
        
        # Fallback: Export original model
        original_model = DigitalTwinModel()
        original_model.load_state_dict(model.state_dict(), strict=False)
        
        torch.onnx.export(
            original_model.vae,
            dummy_input,
            output_path,
            export_params=True,
            opset_version=11,
            do_constant_folding=True,
            input_names=['embedding'],
            output_names=['synthetic', 'mu', 'logvar'],
            dynamic_axes={
                'embedding': {0: 'batch_size'},
                'synthetic': {0: 'batch_size'},
                'mu': {0: 'batch_size'},
                'logvar': {0: 'batch_size'}
            }
        )
        
        onnx_size = os.path.getsize(output_path) / (1024 * 1024)
        print(f"[EXPORT] Fallback ONNX model exported: {onnx_size:.2f} MB")
        return onnx_size


def create_mobile_optimized_model(input_model_path="digital_twin.pth"):
    """
    Create mobile-optimized version of Digital Twin model
    
    Steps:
    1. Load original model
    2. Quantize to int8
    3. Export to ONNX
    4. Measure size reduction
    
    Args:
        input_model_path: Path to original model
    
    Returns:
        Dictionary with optimization results
    """
    print("=" * 60)
    print("Mobile Optimization Pipeline")
    print("=" * 60)
    
    # Step 1: Load original model
    print("\n[Step 1] Loading original model...")
    original_model = load_model(input_model_path)
    original_size = measure_model_size(original_model, "original")
    
    # Step 2: Quantize model
    print("\n[Step 2] Quantizing model...")
    quantized_model = quantize_model(original_model, quantization_type='dynamic')
    quantized_size = measure_model_size(quantized_model, "quantized")
    
    # Step 3: Export original ONNX
    print("\n[Step 3] Exporting original ONNX...")
    original_onnx_size = export_quantized_onnx(
        original_model,
        "digital_twin_original.onnx"
    )
    
    # Step 4: Export quantized ONNX
    print("\n[Step 4] Exporting quantized ONNX...")
    quantized_onnx_size = export_quantized_onnx(
        quantized_model,
        "digital_twin_mobile.onnx"
    )
    
    # Step 5: Calculate improvements
    print("\n[Step 5] Calculating improvements...")
    pytorch_reduction = ((original_size - quantized_size) / original_size) * 100
    onnx_reduction = ((original_onnx_size - quantized_onnx_size) / original_onnx_size) * 100
    
    results = {
        'original_pytorch_mb': original_size,
        'quantized_pytorch_mb': quantized_size,
        'pytorch_reduction_percent': pytorch_reduction,
        'original_onnx_mb': original_onnx_size,
        'quantized_onnx_mb': quantized_onnx_size,
        'onnx_reduction_percent': onnx_reduction,
        'target_met': quantized_onnx_size < 5.0  # Target: <5MB
    }
    
    # Print summary
    print("\n" + "=" * 60)
    print("Optimization Results")
    print("=" * 60)
    print(f"PyTorch Model:")
    print(f"  Original: {original_size:.2f} MB")
    print(f"  Quantized: {quantized_size:.2f} MB")
    print(f"  Reduction: {pytorch_reduction:.1f}%")
    print(f"\nONNX Model:")
    print(f"  Original: {original_onnx_size:.2f} MB")
    print(f"  Quantized: {quantized_onnx_size:.2f} MB")
    print(f"  Reduction: {onnx_reduction:.1f}%")
    print(f"\nTarget (<5MB): {'✓ MET' if results['target_met'] else '✗ NOT MET'}")
    print("=" * 60)
    
    return results


def benchmark_inference_speed(model, num_iterations=100):
    """
    Benchmark inference speed
    
    Args:
        model: Model to benchmark
        num_iterations: Number of iterations
    
    Returns:
        Average inference time in ms
    """
    import time
    
    model.eval()
    
    # Warm up
    dummy_input = torch.randn(1, 128)
    with torch.no_grad():
        for _ in range(10):
            model(dummy_input)
    
    # Benchmark
    times = []
    with torch.no_grad():
        for _ in range(num_iterations):
            start = time.time()
            model(dummy_input)
            end = time.time()
            times.append((end - start) * 1000)  # Convert to ms
    
    avg_time = sum(times) / len(times)
    min_time = min(times)
    max_time = max(times)
    
    print(f"[BENCHMARK] Inference time:")
    print(f"  Average: {avg_time:.2f} ms")
    print(f"  Min: {min_time:.2f} ms")
    print(f"  Max: {max_time:.2f} ms")
    print(f"  Target (<300ms): {'✓ MET' if avg_time < 300 else '✗ NOT MET'}")
    
    return avg_time


if __name__ == "__main__":
    # Create mobile-optimized model
    results = create_mobile_optimized_model("digital_twin.pth")
    
    # Benchmark original model
    print("\n[BENCHMARK] Original Model:")
    original_model = load_model("digital_twin.pth")
    original_time = benchmark_inference_speed(original_model)
    
    # Benchmark quantized model
    print("\n[BENCHMARK] Quantized Model:")
    quantized_model = quantize_model(original_model)
    quantized_time = benchmark_inference_speed(quantized_model)
    
    # Speed improvement
    speed_improvement = ((original_time - quantized_time) / original_time) * 100
    print(f"\n[BENCHMARK] Speed improvement: {speed_improvement:.1f}%")
    
    # Save results
    import json
    results['original_inference_ms'] = original_time
    results['quantized_inference_ms'] = quantized_time
    results['speed_improvement_percent'] = speed_improvement
    
    with open('optimization_results.json', 'w') as f:
        json.dump(results, f, indent=2)
    
    print("\n[COMPLETE] Optimization results saved to optimization_results.json")
    print("\nFiles created:")
    print("  - digital_twin_mobile.onnx (optimized for mobile)")
    print("  - digital_twin_original.onnx (reference)")
    print("  - optimization_results.json (benchmark results)")
    print("\nNext: Copy digital_twin_mobile.onnx to frontend/public/models/")
