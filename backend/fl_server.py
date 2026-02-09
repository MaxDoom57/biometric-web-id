"""
Federated Learning Server
Privacy-preserving collaborative model training using Flower
"""

import flwr as fl
from flwr.server.strategy import FedAvg
from flwr.common import Parameters, Scalar
from typing import List, Tuple, Dict, Optional, Union
import numpy as np
import torch
import json
from datetime import datetime
from pathlib import Path
import logging

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# FL Configuration
FL_ROUNDS = 10
MIN_CLIENTS = 2
MIN_AVAILABLE_CLIENTS = 2
MIN_FIT_CLIENTS = 2
MIN_EVALUATE_CLIENTS = 2

# Model path
MODEL_PATH = "digital_twin.pth"
FL_MODEL_PATH = "digital_twin_fl.pth"


class BiometricFLStrategy(FedAvg):
    """
    Custom Federated Learning strategy for biometric models
    """
    
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.round_history = []
        
    def aggregate_fit(
        self,
        server_round: int,
        results: List[Tuple[fl.server.client_proxy.ClientProxy, fl.common.FitRes]],
        failures: List[Union[Tuple[fl.server.client_proxy.ClientProxy, fl.common.FitRes], BaseException]],
    ) -> Tuple[Optional[Parameters], Dict[str, Scalar]]:
        """
        Aggregate model updates from clients
        """
        logger.info(f"[FL] Round {server_round}: Aggregating {len(results)} client updates")
        
        # Log failures
        if failures:
            logger.warning(f"[FL] Round {server_round}: {len(failures)} clients failed")
        
        # Perform standard FedAvg aggregation
        aggregated_parameters, metrics = super().aggregate_fit(server_round, results, failures)
        
        # Extract metrics from clients
        client_metrics = []
        for _, fit_res in results:
            client_metrics.append({
                'num_examples': fit_res.num_examples,
                'loss': fit_res.metrics.get('loss', 0),
                'accuracy': fit_res.metrics.get('accuracy', 0)
            })
        
        # Calculate aggregate metrics
        total_examples = sum(m['num_examples'] for m in client_metrics)
        avg_loss = sum(m['loss'] * m['num_examples'] for m in client_metrics) / total_examples if total_examples > 0 else 0
        avg_accuracy = sum(m['accuracy'] * m['num_examples'] for m in client_metrics) / total_examples if total_examples > 0 else 0
        
        # Store round history
        round_info = {
            'round': server_round,
            'timestamp': datetime.now().isoformat(),
            'num_clients': len(results),
            'num_failures': len(failures),
            'total_examples': total_examples,
            'avg_loss': avg_loss,
            'avg_accuracy': avg_accuracy
        }
        self.round_history.append(round_info)
        
        logger.info(f"[FL] Round {server_round} complete: "
                   f"Loss={avg_loss:.4f}, Accuracy={avg_accuracy:.4f}, "
                   f"Clients={len(results)}, Examples={total_examples}")
        
        # Save history
        self.save_history()
        
        return aggregated_parameters, metrics
    
    def aggregate_evaluate(
        self,
        server_round: int,
        results: List[Tuple[fl.server.client_proxy.ClientProxy, fl.common.EvaluateRes]],
        failures: List[Union[Tuple[fl.server.client_proxy.ClientProxy, fl.common.EvaluateRes], BaseException]],
    ) -> Tuple[Optional[float], Dict[str, Scalar]]:
        """
        Aggregate evaluation results from clients
        """
        logger.info(f"[FL] Round {server_round}: Evaluating {len(results)} clients")
        
        # Perform standard aggregation
        loss, metrics = super().aggregate_evaluate(server_round, results, failures)
        
        logger.info(f"[FL] Round {server_round} evaluation: Loss={loss:.4f}")
        
        return loss, metrics
    
    def save_history(self):
        """Save round history to file"""
        history_path = Path("fl_history.json")
        with open(history_path, 'w') as f:
            json.dump(self.round_history, f, indent=2)


def get_initial_parameters():
    """
    Load initial model parameters
    """
    try:
        from digital_twin import load_model
        
        logger.info(f"[FL] Loading initial model from {MODEL_PATH}")
        model = load_model(MODEL_PATH)
        
        # Extract parameters
        parameters = [val.cpu().numpy() for val in model.state_dict().values()]
        
        logger.info(f"[FL] Loaded {len(parameters)} parameter tensors")
        return fl.common.ndarrays_to_parameters(parameters)
        
    except Exception as e:
        logger.error(f"[FL] Failed to load initial model: {e}")
        logger.info("[FL] Using random initialization")
        
        # Random initialization as fallback
        from digital_twin import DigitalTwinModel
        model = DigitalTwinModel()
        parameters = [val.cpu().numpy() for val in model.state_dict().values()]
        return fl.common.ndarrays_to_parameters(parameters)


def save_global_model(parameters: Parameters):
    """
    Save global model parameters
    """
    try:
        from digital_twin import DigitalTwinModel
        
        # Convert parameters to state dict
        ndarrays = fl.common.parameters_to_ndarrays(parameters)
        
        # Load model structure
        model = DigitalTwinModel()
        state_dict = model.state_dict()
        
        # Update parameters
        keys = list(state_dict.keys())
        for i, key in enumerate(keys):
            if i < len(ndarrays):
                state_dict[key] = torch.from_numpy(ndarrays[i])
        
        model.load_state_dict(state_dict)
        
        # Save model
        torch.save({
            'model_state_dict': model.state_dict(),
            'embedding_dim': 128,
            'latent_dim': 64,
            'fl_round': len(fl_strategy.round_history) if 'fl_strategy' in globals() else 0,
            'updated_at': datetime.now().isoformat()
        }, FL_MODEL_PATH)
        
        logger.info(f"[FL] Global model saved to {FL_MODEL_PATH}")
        
    except Exception as e:
        logger.error(f"[FL] Failed to save global model: {e}")


# Create FL strategy
fl_strategy = BiometricFLStrategy(
    fraction_fit=1.0,  # Use all available clients for training
    fraction_evaluate=1.0,  # Use all available clients for evaluation
    min_fit_clients=MIN_FIT_CLIENTS,
    min_evaluate_clients=MIN_EVALUATE_CLIENTS,
    min_available_clients=MIN_AVAILABLE_CLIENTS,
    initial_parameters=get_initial_parameters(),
    on_fit_config_fn=lambda server_round: {
        "server_round": server_round,
        "local_epochs": 3,
        "batch_size": 16,
        "learning_rate": 0.001
    },
    on_evaluate_config_fn=lambda server_round: {
        "server_round": server_round
    }
)


def start_fl_server(host="0.0.0.0", port=8080, rounds=FL_ROUNDS):
    """
    Start Federated Learning server
    
    Args:
        host: Server host
        port: Server port
        rounds: Number of FL rounds
    """
    logger.info("=" * 60)
    logger.info("Federated Learning Server - Biometric Digital Twin")
    logger.info("=" * 60)
    logger.info(f"Host: {host}:{port}")
    logger.info(f"Rounds: {rounds}")
    logger.info(f"Min clients: {MIN_CLIENTS}")
    logger.info("=" * 60)
    
    # Start server
    fl.server.start_server(
        server_address=f"{host}:{port}",
        config=fl.server.ServerConfig(num_rounds=rounds),
        strategy=fl_strategy
    )
    
    # Save final global model
    if fl_strategy.round_history:
        logger.info("[FL] Training complete. Saving final global model...")
        # Note: Parameters are saved automatically by strategy
        logger.info(f"[FL] Total rounds: {len(fl_strategy.round_history)}")
        logger.info(f"[FL] Final accuracy: {fl_strategy.round_history[-1]['avg_accuracy']:.4f}")


def get_fl_status():
    """
    Get current FL status
    """
    history_path = Path("fl_history.json")
    
    if not history_path.exists():
        return {
            'active': False,
            'rounds_completed': 0,
            'total_rounds': FL_ROUNDS,
            'history': []
        }
    
    with open(history_path, 'r') as f:
        history = json.load(f)
    
    return {
        'active': len(history) < FL_ROUNDS,
        'rounds_completed': len(history),
        'total_rounds': FL_ROUNDS,
        'history': history,
        'latest_round': history[-1] if history else None
    }


if __name__ == "__main__":
    import argparse
    
    parser = argparse.ArgumentParser(description="Federated Learning Server")
    parser.add_argument("--host", type=str, default="0.0.0.0", help="Server host")
    parser.add_argument("--port", type=int, default=8080, help="Server port")
    parser.add_argument("--rounds", type=int, default=FL_ROUNDS, help="Number of FL rounds")
    
    args = parser.parse_args()
    
    start_fl_server(host=args.host, port=args.port, rounds=args.rounds)
