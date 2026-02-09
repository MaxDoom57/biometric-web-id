"""
Biometric Digital Twin - VAE Model
Adaptive face embedding model resistant to aging and appearance changes
"""

import torch
import torch.nn as nn
import torch.nn.functional as F
import torch.optim as optim
from torch.utils.data import Dataset, DataLoader
import numpy as np
import json
import os
from datetime import datetime, timedelta
from pathlib import Path

# Face-api.js produces 128-dimensional embeddings
EMBEDDING_DIM = 128
LATENT_DIM = 64  # Compressed representation

class FaceEmbeddingVAE(nn.Module):
    """
    Variational Autoencoder for face embeddings
    Learns to generate synthetic embeddings that adapt to aging
    """
    
    def __init__(self, embedding_dim=EMBEDDING_DIM, latent_dim=LATENT_DIM):
        super(FaceEmbeddingVAE, self).__init__()
        
        # Encoder
        self.encoder = nn.Sequential(
            nn.Linear(embedding_dim, 96),
            nn.ReLU(),
            nn.BatchNorm1d(96),
            nn.Dropout(0.2),
            nn.Linear(96, 80),
            nn.ReLU(),
            nn.BatchNorm1d(80),
        )
        
        # Latent space
        self.fc_mu = nn.Linear(80, latent_dim)
        self.fc_logvar = nn.Linear(80, latent_dim)
        
        # Decoder
        self.decoder = nn.Sequential(
            nn.Linear(latent_dim, 80),
            nn.ReLU(),
            nn.BatchNorm1d(80),
            nn.Dropout(0.2),
            nn.Linear(80, 96),
            nn.ReLU(),
            nn.BatchNorm1d(96),
            nn.Linear(96, embedding_dim),
            nn.Tanh()  # Normalize output to [-1, 1]
        )
        
    def encode(self, x):
        """Encode input to latent space"""
        h = self.encoder(x)
        mu = self.fc_mu(h)
        logvar = self.fc_logvar(h)
        return mu, logvar
    
    def reparameterize(self, mu, logvar):
        """Reparameterization trick"""
        std = torch.exp(0.5 * logvar)
        eps = torch.randn_like(std)
        return mu + eps * std
    
    def decode(self, z):
        """Decode latent representation to embedding"""
        return self.decoder(z)
    
    def forward(self, x):
        """Full forward pass"""
        mu, logvar = self.encode(x)
        z = self.reparameterize(mu, logvar)
        reconstruction = self.decode(z)
        return reconstruction, mu, logvar


class AgingAdaptationLayer(nn.Module):
    """
    Learns aging patterns to adapt embeddings over time
    """
    
    def __init__(self, latent_dim=LATENT_DIM):
        super(AgingAdaptationLayer, self).__init__()
        
        # Age factor network
        self.age_network = nn.Sequential(
            nn.Linear(1, 16),  # Input: years since enrollment
            nn.ReLU(),
            nn.Linear(16, 32),
            nn.ReLU(),
            nn.Linear(32, latent_dim),
            nn.Tanh()
        )
        
    def forward(self, z, years_elapsed):
        """
        Apply aging adaptation to latent representation
        
        Args:
            z: Latent representation [batch_size, latent_dim]
            years_elapsed: Years since enrollment [batch_size, 1]
        
        Returns:
            Adapted latent representation
        """
        age_bias = self.age_network(years_elapsed)
        # Small adaptation factor (max 10% change)
        return z + 0.1 * age_bias


class DigitalTwinModel(nn.Module):
    """
    Complete Digital Twin model with VAE and aging adaptation
    """
    
    def __init__(self, embedding_dim=EMBEDDING_DIM, latent_dim=LATENT_DIM):
        super(DigitalTwinModel, self).__init__()
        
        self.vae = FaceEmbeddingVAE(embedding_dim, latent_dim)
        self.aging_layer = AgingAdaptationLayer(latent_dim)
        
    def forward(self, x, years_elapsed=None):
        """
        Generate synthetic embedding with optional aging adaptation
        
        Args:
            x: Input embedding [batch_size, embedding_dim]
            years_elapsed: Optional years since enrollment
        
        Returns:
            Synthetic embedding, mu, logvar
        """
        mu, logvar = self.vae.encode(x)
        z = self.vae.reparameterize(mu, logvar)
        
        # Apply aging adaptation if provided
        if years_elapsed is not None:
            z = self.aging_layer(z, years_elapsed)
        
        synthetic = self.vae.decode(z)
        return synthetic, mu, logvar


def vae_loss(reconstruction, x, mu, logvar, beta=1.0):
    """
    VAE loss function (reconstruction + KL divergence)
    
    Args:
        reconstruction: Reconstructed embedding
        x: Original embedding
        mu: Mean of latent distribution
        logvar: Log variance of latent distribution
        beta: Weight for KL divergence (beta-VAE)
    
    Returns:
        Total loss, reconstruction loss, KL divergence
    """
    # Reconstruction loss (MSE)
    recon_loss = F.mse_loss(reconstruction, x, reduction='mean')
    
    # KL divergence
    kl_loss = -0.5 * torch.sum(1 + logvar - mu.pow(2) - logvar.exp())
    kl_loss = kl_loss / x.size(0)  # Average over batch
    
    # Total loss
    total_loss = recon_loss + beta * kl_loss
    
    return total_loss, recon_loss, kl_loss


class FaceEmbeddingDataset(Dataset):
    """
    Dataset for face embeddings
    """
    
    def __init__(self, embeddings, ages=None):
        """
        Args:
            embeddings: List or array of face embeddings
            ages: Optional list of ages (years since enrollment)
        """
        self.embeddings = torch.FloatTensor(embeddings)
        self.ages = torch.FloatTensor(ages).unsqueeze(1) if ages is not None else None
        
    def __len__(self):
        return len(self.embeddings)
    
    def __getitem__(self, idx):
        if self.ages is not None:
            return self.embeddings[idx], self.ages[idx]
        return self.embeddings[idx]


def train_digital_twin(embeddings, epochs=100, batch_size=32, learning_rate=0.001, beta=1.0):
    """
    Train Digital Twin VAE model
    
    Args:
        embeddings: List of face embeddings (numpy arrays)
        epochs: Number of training epochs
        batch_size: Batch size
        learning_rate: Learning rate
        beta: Beta parameter for beta-VAE
    
    Returns:
        Trained model, training history
    """
    # Create dataset and dataloader
    dataset = FaceEmbeddingDataset(embeddings)
    dataloader = DataLoader(dataset, batch_size=batch_size, shuffle=True)
    
    # Initialize model
    model = DigitalTwinModel()
    optimizer = optim.Adam(model.parameters(), lr=learning_rate)
    
    # Training history
    history = {
        'total_loss': [],
        'recon_loss': [],
        'kl_loss': []
    }
    
    # Training loop
    model.train()
    for epoch in range(epochs):
        epoch_total_loss = 0
        epoch_recon_loss = 0
        epoch_kl_loss = 0
        
        for batch in dataloader:
            # Forward pass
            reconstruction, mu, logvar = model(batch)
            
            # Compute loss
            total_loss, recon_loss, kl_loss = vae_loss(reconstruction, batch, mu, logvar, beta)
            
            # Backward pass
            optimizer.zero_grad()
            total_loss.backward()
            optimizer.step()
            
            # Track losses
            epoch_total_loss += total_loss.item()
            epoch_recon_loss += recon_loss.item()
            epoch_kl_loss += kl_loss.item()
        
        # Average losses
        num_batches = len(dataloader)
        epoch_total_loss /= num_batches
        epoch_recon_loss /= num_batches
        epoch_kl_loss /= num_batches
        
        history['total_loss'].append(epoch_total_loss)
        history['recon_loss'].append(epoch_recon_loss)
        history['kl_loss'].append(epoch_kl_loss)
        
        if (epoch + 1) % 10 == 0:
            print(f"Epoch [{epoch+1}/{epochs}] - "
                  f"Total Loss: {epoch_total_loss:.4f}, "
                  f"Recon Loss: {epoch_recon_loss:.4f}, "
                  f"KL Loss: {epoch_kl_loss:.4f}")
    
    return model, history


def export_to_onnx(model, output_path="digital_twin.onnx"):
    """
    Export trained model to ONNX format for web inference
    
    Args:
        model: Trained DigitalTwinModel
        output_path: Path to save ONNX model
    """
    model.eval()
    
    # Dummy input (single embedding)
    dummy_input = torch.randn(1, EMBEDDING_DIM)
    
    # Export to ONNX
    torch.onnx.export(
        model.vae,  # Export only VAE (aging handled separately)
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
    
    print(f"Model exported to {output_path}")


def save_model(model, path="digital_twin.pth"):
    """Save model checkpoint"""
    torch.save({
        'model_state_dict': model.state_dict(),
        'embedding_dim': EMBEDDING_DIM,
        'latent_dim': LATENT_DIM
    }, path)
    print(f"Model saved to {path}")


def load_model(path="digital_twin.pth"):
    """Load model checkpoint"""
    checkpoint = torch.load(path)
    model = DigitalTwinModel(
        embedding_dim=checkpoint['embedding_dim'],
        latent_dim=checkpoint['latent_dim']
    )
    model.load_state_dict(checkpoint['model_state_dict'])
    return model


if __name__ == "__main__":
    # Example: Train on sample embeddings
    print("Biometric Digital Twin - VAE Training")
    print("=" * 50)
    
    # Generate sample embeddings (replace with real data)
    num_samples = 100
    sample_embeddings = np.random.randn(num_samples, EMBEDDING_DIM).astype(np.float32)
    
    # Normalize embeddings
    sample_embeddings = sample_embeddings / np.linalg.norm(sample_embeddings, axis=1, keepdims=True)
    
    print(f"Training on {num_samples} sample embeddings...")
    
    # Train model
    model, history = train_digital_twin(
        sample_embeddings,
        epochs=50,
        batch_size=16,
        learning_rate=0.001,
        beta=1.0
    )
    
    # Save model
    save_model(model, "digital_twin.pth")
    
    # Export to ONNX
    export_to_onnx(model, "digital_twin.onnx")
    
    print("\nTraining complete!")
    print(f"Final Total Loss: {history['total_loss'][-1]:.4f}")
    print(f"Final Recon Loss: {history['recon_loss'][-1]:.4f}")
    print(f"Final KL Loss: {history['kl_loss'][-1]:.4f}")
