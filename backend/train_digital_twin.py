"""
Digital Twin Training Script
Trains VAE on real face embeddings from enrollment data
"""

import numpy as np
import json
import os
from pathlib import Path
from digital_twin import (
    train_digital_twin,
    export_to_onnx,
    save_model,
    DigitalTwinModel
)

def load_embeddings_from_database():
    """
    Load face embeddings from database
    In production, this would query the database
    For now, we'll use a placeholder
    """
    # TODO: Implement database query
    # Example:
    # from database import SessionLocal
    # from models import User
    # db = SessionLocal()
    # users = db.query(User).all()
    # embeddings = [json.loads(user.face_descriptor) for user in users]
    
    print("Loading embeddings from database...")
    print("Note: Using sample data. Replace with real database query.")
    
    # Sample embeddings (replace with real data)
    embeddings = []
    return embeddings


def load_embeddings_from_files(data_dir="training_data"):
    """
    Load face embeddings from JSON files
    
    Expected format:
    training_data/
        user1.json: {"embedding": [0.1, 0.2, ...], "age": 25, "enrolled_at": "2024-01-01"}
        user2.json: {"embedding": [0.3, 0.4, ...], "age": 30, "enrolled_at": "2024-02-01"}
    """
    data_path = Path(data_dir)
    
    if not data_path.exists():
        print(f"Creating {data_dir} directory...")
        data_path.mkdir(parents=True, exist_ok=True)
        return []
    
    embeddings = []
    metadata = []
    
    for file_path in data_path.glob("*.json"):
        try:
            with open(file_path, 'r') as f:
                data = json.load(f)
                
            if 'embedding' in data:
                embeddings.append(data['embedding'])
                metadata.append({
                    'age': data.get('age', 0),
                    'enrolled_at': data.get('enrolled_at', ''),
                    'file': file_path.name
                })
        except Exception as e:
            print(f"Error loading {file_path}: {e}")
    
    return embeddings, metadata


def augment_embeddings(embeddings, augmentation_factor=5):
    """
    Augment embeddings with noise to simulate variations
    
    Args:
        embeddings: List of embeddings
        augmentation_factor: Number of augmented versions per embedding
    
    Returns:
        Augmented embeddings
    """
    augmented = []
    
    for embedding in embeddings:
        embedding_array = np.array(embedding)
        
        # Original
        augmented.append(embedding_array)
        
        # Augmented versions
        for _ in range(augmentation_factor - 1):
            # Add small Gaussian noise (simulates lighting, angle, expression changes)
            noise = np.random.normal(0, 0.05, embedding_array.shape)
            augmented_embedding = embedding_array + noise
            
            # Normalize
            augmented_embedding = augmented_embedding / np.linalg.norm(augmented_embedding)
            
            augmented.append(augmented_embedding)
    
    return augmented


def simulate_aging_dataset(embeddings, max_years=10):
    """
    Simulate aging by creating variations of embeddings
    
    Args:
        embeddings: List of embeddings
        max_years: Maximum years to simulate
    
    Returns:
        Embeddings with simulated aging, corresponding ages
    """
    aged_embeddings = []
    ages = []
    
    for embedding in embeddings:
        embedding_array = np.array(embedding)
        
        # Create versions for different ages
        for years in range(0, max_years + 1):
            # Simulate aging with drift
            # Aging factor: small linear drift + noise
            aging_factor = years * 0.01  # 1% drift per year
            drift = np.random.normal(0, aging_factor, embedding_array.shape)
            
            aged_embedding = embedding_array + drift
            aged_embedding = aged_embedding / np.linalg.norm(aged_embedding)
            
            aged_embeddings.append(aged_embedding)
            ages.append(years)
    
    return aged_embeddings, ages


def main():
    """Main training pipeline"""
    print("=" * 60)
    print("Biometric Digital Twin - Training Pipeline")
    print("=" * 60)
    
    # Step 1: Load embeddings
    print("\n[Step 1] Loading embeddings...")
    embeddings, metadata = load_embeddings_from_files("training_data")
    
    if len(embeddings) == 0:
        print("No embeddings found. Generating sample data...")
        # Generate sample data for demonstration
        num_samples = 50
        embeddings = [
            (np.random.randn(128) / np.linalg.norm(np.random.randn(128))).tolist()
            for _ in range(num_samples)
        ]
        print(f"Generated {num_samples} sample embeddings")
    else:
        print(f"Loaded {len(embeddings)} embeddings")
    
    # Step 2: Augment embeddings
    print("\n[Step 2] Augmenting embeddings...")
    augmented_embeddings = augment_embeddings(embeddings, augmentation_factor=5)
    print(f"Augmented to {len(augmented_embeddings)} embeddings")
    
    # Step 3: Simulate aging
    print("\n[Step 3] Simulating aging dataset...")
    aged_embeddings, ages = simulate_aging_dataset(augmented_embeddings, max_years=10)
    print(f"Created aging dataset with {len(aged_embeddings)} samples")
    print(f"Age range: 0-10 years")
    
    # Step 4: Train model
    print("\n[Step 4] Training Digital Twin model...")
    model, history = train_digital_twin(
        aged_embeddings,
        epochs=100,
        batch_size=32,
        learning_rate=0.001,
        beta=1.0
    )
    
    # Step 5: Save model
    print("\n[Step 5] Saving model...")
    save_model(model, "digital_twin.pth")
    
    # Step 6: Export to ONNX
    print("\n[Step 6] Exporting to ONNX...")
    export_to_onnx(model, "digital_twin.onnx")
    
    # Step 7: Save metadata
    print("\n[Step 7] Saving training metadata...")
    training_info = {
        'num_original_embeddings': len(embeddings),
        'num_augmented_embeddings': len(augmented_embeddings),
        'num_aged_embeddings': len(aged_embeddings),
        'embedding_dim': 128,
        'latent_dim': 64,
        'epochs': 100,
        'final_total_loss': history['total_loss'][-1],
        'final_recon_loss': history['recon_loss'][-1],
        'final_kl_loss': history['kl_loss'][-1],
        'trained_at': str(np.datetime64('now'))
    }
    
    with open('digital_twin_info.json', 'w') as f:
        json.dump(training_info, f, indent=2)
    
    print("\n" + "=" * 60)
    print("Training Complete!")
    print("=" * 60)
    print(f"Original embeddings: {len(embeddings)}")
    print(f"Augmented embeddings: {len(augmented_embeddings)}")
    print(f"Aged embeddings: {len(aged_embeddings)}")
    print(f"Final Total Loss: {history['total_loss'][-1]:.4f}")
    print(f"Final Recon Loss: {history['recon_loss'][-1]:.4f}")
    print(f"Final KL Loss: {history['kl_loss'][-1]:.4f}")
    print("\nFiles created:")
    print("  - digital_twin.pth (PyTorch model)")
    print("  - digital_twin.onnx (ONNX model for web)")
    print("  - digital_twin_info.json (training metadata)")
    print("\nNext: Copy digital_twin.onnx to frontend/public/models/")


if __name__ == "__main__":
    main()
