package com.nufinance.backend.dto

import java.math.BigDecimal

data class SummaryResponse(
    val totalInput: BigDecimal,
    val totalOutput: BigDecimal,
    val totalByCategory: Map<String, BigDecimal>
)
