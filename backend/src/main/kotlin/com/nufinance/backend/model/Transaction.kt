package com.nufinance.backend.model

import jakarta.persistence.*
import java.math.BigDecimal
import java.time.LocalDate
import java.util.*

@Entity
@Table(name = "transactions")
class Transaction(
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    var id: UUID? = null,

    @Column(nullable = false)
    var date: LocalDate,

    @Column(nullable = false)
    var description: String,

    @Column(nullable = false)
    var amount: BigDecimal,

    @Column(nullable = false)
    var category: String,

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    var type: TransactionType,

    @Column(nullable = false)
    var source: String
) {
    // No-arg constructor for Hibernate
    constructor() : this(null, LocalDate.now(), "", BigDecimal.ZERO, "", TransactionType.OUTPUT, "")
}
