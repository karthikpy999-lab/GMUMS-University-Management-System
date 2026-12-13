package com.gmu.university.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

@Entity
@Table(name = "departments", uniqueConstraints = {
        @UniqueConstraint(name = "uk_department_code", columnNames = "code"),
        @UniqueConstraint(name = "uk_department_name", columnNames = "name")
})
public class Department extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 120)
    private String name;

    @Column(nullable = false, length = 20)
    private String code;

    @Column(length = 120)
    private String head;

    @Column(length = 500)
    private String description;

    public Department() {
    }

    public Department(String name, String code, String head, String description) {
        this.name = name;
        this.code = code;
        this.head = head;
        this.description = description;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }
    public String getHead() { return head; }
    public void setHead(String head) { this.head = head; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
}
