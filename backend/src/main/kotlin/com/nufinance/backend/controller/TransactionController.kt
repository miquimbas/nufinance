package com.nufinance.backend.controller

import com.nufinance.backend.dto.SummaryResponse
import com.nufinance.backend.dto.TransactionRequest
import com.nufinance.backend.dto.TransactionResponse
import com.nufinance.backend.service.TransactionService
import jakarta.validation.Valid
import org.springframework.format.annotation.DateTimeFormat
import org.springframework.validation.annotation.Validated
import org.springframework.web.bind.annotation.*
import java.time.LocalDate

@RestController
@RequestMapping("/transactions")
@Validated
class TransactionController(private val service: TransactionService) {

    @PostMapping
    fun createTransactions(@RequestBody @Valid requests: List<TransactionRequest>): List<TransactionResponse> {
        return service.saveAll(requests)
    }

    @GetMapping
    fun getTransactions(
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) startDate: LocalDate?,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) endDate: LocalDate?,
        @RequestParam(required = false) category: String?
    ): List<TransactionResponse> {
        return service.findTransactions(startDate, endDate, category)
    }

    @GetMapping("/summary")
    fun getSummary(): SummaryResponse {
        return service.getSummary()
    }
}
