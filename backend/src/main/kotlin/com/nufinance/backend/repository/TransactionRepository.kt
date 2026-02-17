package com.nufinance.backend.repository

import com.nufinance.backend.model.Transaction
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.stereotype.Repository
import java.time.LocalDate
import java.util.*

@Repository
interface TransactionRepository : JpaRepository<Transaction, UUID> {
    fun findByDateBetween(
        startDate: LocalDate,
        endDate: LocalDate
    ): List<Transaction>

    fun findByDateBetweenAndCategoryIgnoreCase(
        startDate: LocalDate,
        endDate: LocalDate,
        category: String
    ): List<Transaction>
}
