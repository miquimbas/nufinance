package com.nufinance.backend.dto

import com.nufinance.backend.model.TransactionType
import java.math.BigDecimal
import java.time.LocalDate
import java.util.*

data class TransactionResponse(
    val id: UUID?,
    val date: LocalDate,
    val description: String,
    val amount: BigDecimal,
    val category: String,
    val type: TransactionType,
    val source: String
)
