package com.nufinance.backend.service

import com.nufinance.backend.dto.SummaryResponse
import com.nufinance.backend.dto.TransactionRequest
import com.nufinance.backend.dto.TransactionResponse
import com.nufinance.backend.model.Transaction
import com.nufinance.backend.model.TransactionType
import com.nufinance.backend.repository.TransactionRepository
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.math.BigDecimal
import java.time.LocalDate

@Service
class TransactionService(private val repository: TransactionRepository) {

    @Transactional
    fun saveAll(requests: List<TransactionRequest>): List<TransactionResponse> {
        val transactions = requests.map { request ->
            Transaction(
                date = request.date!!,
                description = request.description!!,
                amount = request.amount!!,
                category = request.category!!,
                type = request.type!!,
                source = request.source!!
            )
        }
        return repository.saveAll(transactions).map { it.toResponse() }
    }

    fun findTransactions(startDate: LocalDate?, endDate: LocalDate?, category: String?): List<TransactionResponse> {
        val start = startDate ?: LocalDate.of(1900, 1, 1)
        val end = endDate ?: LocalDate.of(2100, 12, 31)

        val transactions = if (!category.isNullOrBlank()) {
            repository.findByDateBetweenAndCategoryIgnoreCase(start, end, category)
        } else {
            repository.findByDateBetween(start, end)
        }

        return transactions.map { it.toResponse() }
    }

    fun getSummary(): SummaryResponse {
        val transactions = repository.findAll()
        val totalInput = transactions.filter { it.type == TransactionType.INPUT }
            .fold(BigDecimal.ZERO) { acc, t -> acc.add(t.amount) }
        val totalOutput = transactions.filter { it.type == TransactionType.OUTPUT }
            .fold(BigDecimal.ZERO) { acc, t -> acc.add(t.amount) }

        val totalByCategory = transactions.filter { it.type == TransactionType.OUTPUT }
            .groupBy { it.category }
            .mapValues { entry ->
                entry.value.fold(BigDecimal.ZERO) { acc, t -> acc.add(t.amount) }
            }

        return SummaryResponse(totalInput, totalOutput, totalByCategory)
    }

    private fun Transaction.toResponse() = TransactionResponse(
        id = id,
        date = date,
        description = description,
        amount = amount,
        category = category,
        type = type,
        source = source
    )
}
