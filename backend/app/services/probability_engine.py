import numpy as np
from typing import Dict, List, Optional

class ProbabilityEngine:
    """Monte Carlo simulation engine for market outcomes."""

    @staticmethod
    def run_monte_carlo(
        historical_data: Dict,
        news_sentiment: Dict,
        sector: str,
        time_horizon_days: int = 90,
        num_simulations: int = 10000
    ) -> Dict:
        """
        Run 10,000 Monte Carlo simulations for a given sector.
        Returns probability distribution and percentile outcomes.
        """
        # Extract historical price data
        prices = ProbabilityEngine._extract_prices(historical_data, sector)
        
        if not prices or len(prices) < 30:
            # Not enough data for simulation
            return ProbabilityEngine._fallback_response(sector, news_sentiment)

        # Calculate historical returns
        returns = np.diff(np.log(prices))
        
        # Calculate drift (mu) and volatility (sigma)
        mu = np.mean(returns)
        sigma = np.std(returns)
        
        # Adjust drift based on news sentiment (-1 to 1 scale)
        sentiment_adjustment = ProbabilityEngine._sentiment_to_drift(news_sentiment)
        adjusted_mu = mu + (sentiment_adjustment * sigma * 0.05)
        
        # Current price
        current_price = prices[-1]
        
        # Run Monte Carlo simulation using Geometric Brownian Motion
        simulations = ProbabilityEngine._simulate_gbm(
            current_price=current_price,
            mu=adjusted_mu,
            sigma=sigma,
            time_horizon_days=time_horizon_days,
            num_simulations=num_simulations
        )
        
        # Calculate percentiles
        percentiles = {
            "p5": float(np.percentile(simulations, 5)),
            "p25": float(np.percentile(simulations, 25)),
            "p50": float(np.percentile(simulations, 50)),  # Median
            "p75": float(np.percentile(simulations, 75)),
            "p95": float(np.percentile(simulations, 95))
        }
        
        # Calculate probability of positive return
        final_prices = simulations[:, -1]
        prob_positive = float(np.mean(final_prices > current_price) * 100)
        
        # Calculate expected return
        expected_return = float((np.mean(final_prices) - current_price) / current_price * 100)
        
        # Determine outcome based on median
        median_return = (percentiles["p50"] - current_price) / current_price * 100
        if median_return > 5:
            outcome = "positive"
            conviction = "High" if prob_positive > 70 else "Moderate"
        elif median_return < -5:
            outcome = "negative"
            conviction = "High" if prob_positive < 30 else "Moderate"
        else:
            outcome = "uncertain"
            conviction = "Low"
        
        return {
            "sector": sector,
            "current_value": current_price,
            "time_horizon_days": time_horizon_days,
            "num_simulations": num_simulations,
            "expected_return_pct": round(expected_return, 2),
            "probability_positive": round(prob_positive, 1),
            "percentiles": {k: round(v, 2) for k, v in percentiles.items()},
            "percentile_returns": {
                "p5": round((percentiles["p5"] - current_price) / current_price * 100, 2),
                "p25": round((percentiles["p25"] - current_price) / current_price * 100, 2),
                "p50": round((percentiles["p50"] - current_price) / current_price * 100, 2),
                "p75": round((percentiles["p75"] - current_price) / current_price * 100, 2),
                "p95": round((percentiles["p95"] - current_price) / current_price * 100, 2),
            },
            "outcome": outcome,
            "conviction": conviction,
            "volatility": round(sigma * np.sqrt(252) * 100, 2),  # Annualized volatility
            "data_points": len(prices)
        }

    @staticmethod
    def _extract_prices(historical_data: Dict, sector: str) -> List[float]:
        """Extract price series from historical data."""
        if not historical_data.get("series"):
            return []
        
        # Get the first available price series
        for series_name, series_data in historical_data["series"].items():
            if "values" in series_data and len(series_data["values"]) > 0:
                return series_data["values"]
        
        return []

    @staticmethod
    def _sentiment_to_drift(sentiment: Dict) -> float:
        """Convert news sentiment to a drift adjustment (-1 to 1)."""
        pos = sentiment.get("positive", 0)
        neg = sentiment.get("negative", 0)
        total = pos + neg
        
        if total == 0:
            return 0.0
        
        return (pos - neg) / total

    @staticmethod
    def _simulate_gbm(
        current_price: float,
        mu: float,
        sigma: float,
        time_horizon_days: int,
        num_simulations: int
    ) -> np.ndarray:
        """
        Simulate Geometric Brownian Motion for num_simulations paths.
        Returns array of shape (num_simulations, time_horizon_days).
        """
        # Time step (daily)
        dt = 1.0
        
        # Generate random shocks
        Z = np.random.standard_normal((num_simulations, time_horizon_days))
        
        # GBM formula: S(t+1) = S(t) * exp((mu - sigma^2/2)*dt + sigma*sqrt(dt)*Z)
        drift = (mu - 0.5 * sigma**2) * dt
        diffusion = sigma * np.sqrt(dt) * Z
        
        # Calculate log returns
        log_returns = drift + diffusion
        
        # Calculate cumulative returns
        cumulative_returns = np.cumsum(log_returns, axis=1)
        
        # Calculate price paths
        price_paths = current_price * np.exp(cumulative_returns)
        
        # Prepend current price to each path
        price_paths = np.column_stack([
            np.full(num_simulations, current_price),
            price_paths
        ])
        
        return price_paths

    @staticmethod
    def _fallback_response(sector: str, sentiment: Dict) -> Dict:
        """Fallback when insufficient data for Monte Carlo."""
        pos = sentiment.get("positive", 0)
        neg = sentiment.get("negative", 0)
        total = pos + neg
        
        if total == 0:
            prob_positive = 50.0
        else:
            prob_positive = (pos / total) * 100
        
        return {
            "sector": sector,
            "current_value": 0,
            "time_horizon_days": 90,
            "num_simulations": 0,
            "expected_return_pct": 0,
            "probability_positive": round(prob_positive, 1),
            "percentiles": {},
            "percentile_returns": {},
            "outcome": "uncertain" if 40 < prob_positive < 60 else ("positive" if prob_positive >= 60 else "negative"),
            "conviction": "Insufficient",
            "volatility": 0,
            "data_points": 0
        }

probability_engine = ProbabilityEngine()