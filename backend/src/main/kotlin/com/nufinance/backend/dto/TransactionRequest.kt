package com.nufinance.backend.dto

import com.nufinance.backend.model.TransactionType
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.NotNull
import java.math.BigDecimal
import java.time.LocalDate

data class TransactionRequest(
    @field:NotNull(message = "Date is required")
    val date: LocalDate?,

    @field:NotBlank(message = "Description is required")
    val description: String?,

    @field:NotNull(message = "Amount is required")
    val amount: BigDecimal?,

    @field:NotBlank(message = "Category is required")
    val category: String?,

    @field:NotNull(message = "Type is required")
    val type: TransactionType?,

    @field:NotBlank(message = "Source is required")
    val source: String?
)
