package com.example.demo.config;

import java.util.ArrayList;
import java.util.List;

import com.example.demo.entity.TestQuestion;

// Starting question bank of the online tests: 12 questions each for JAVA, PYTHON, CPP and SQL.
// Each test gives the candidate 10 random questions. More questions can be added later: add a line here
// (a category is filled only when it has no questions yet) or insert rows in the test_questions table.
public final class TestBank {

    private TestBank() {}

    private static TestQuestion q(String cat, String level, String text, String a, String b, String c, String d, int correct, String why) {
        return TestQuestion.of(cat, level, text, a, b, c, d, correct, why);
    }

    public static List<TestQuestion> forCategory(String category) {
        List<TestQuestion> all = new ArrayList<>();
        switch (category) {
            case "JAVA" -> java(all);
            case "PYTHON" -> python(all);
            case "CPP" -> cpp(all);
            case "SQL" -> sql(all);
            default -> { }
        }
        return all;
    }

    private static void java(List<TestQuestion> l) {
        String c = "JAVA";
        l.add(q(c, "EASY", "Which keyword is used to inherit a class in Java?", "implements", "inherits", "extends", "super", 2,
                "A class inherits another class with extends. implements is used for interfaces."));
        l.add(q(c, "EASY", "What is the default value of an int instance variable in Java?", "null", "0", "undefined", "-1", 1,
                "Numeric instance variables are set to 0 by default. Local variables get no default value."));
        l.add(q(c, "EASY", "Which collection does NOT allow duplicate elements?", "HashSet", "ArrayList", "LinkedList", "Vector", 0,
                "A Set keeps only unique elements. List types such as ArrayList allow duplicates."));
        l.add(q(c, "EASY", "What is the size of an int in Java?", "8 bits", "16 bits", "32 bits", "64 bits", 2,
                "An int is always 32 bits (4 bytes) in Java, on every platform."));
        l.add(q(c, "EASY", "Which method is the starting point of a Java application?", "start()", "run()", "init()", "main()", 3,
                "The JVM starts a program by calling public static void main(String[] args)."));
        l.add(q(c, "EASY", "Which of these is NOT a primitive data type in Java?", "String", "int", "boolean", "char", 0,
                "String is a class (an object). int, boolean and char are primitive types."));
        l.add(q(c, "MEDIUM", "Which keyword stops a class from being inherited?", "static", "const", "final", "private", 2,
                "A final class cannot be extended. const is reserved in Java but not used."));
        l.add(q(c, "EASY", "What does JVM stand for?", "Java Variable Method", "Java Virtual Machine", "Java Verified Machine", "Joint Virtual Module", 1,
                "The JVM (Java Virtual Machine) runs compiled Java bytecode."));
        l.add(q(c, "MEDIUM", "Which interface lets you define a custom sort order in a separate class?", "Comparable", "Iterable", "Cloneable", "Comparator", 3,
                "Comparator has compare(a, b) and can be written outside the class. Comparable defines the natural order inside the class."));
        l.add(q(c, "MEDIUM", "What is the output of System.out.println(10 / 4);", "2.5", "3", "2", "2.0", 2,
                "Both numbers are int, so integer division is used and the decimal part is dropped."));
        l.add(q(c, "EASY", "Which exception is thrown when an int is divided by zero?", "ArithmeticException", "NullPointerException", "NumberFormatException", "IOException", 0,
                "Dividing an integer by zero throws java.lang.ArithmeticException."));
        l.add(q(c, "MEDIUM", "In Spring Boot, which annotation marks the main class that starts the application?", "@Controller", "@SpringBootApplication", "@Service", "@Entity", 1,
                "@SpringBootApplication turns on auto configuration and component scanning for the project."));
    }

    private static void python(List<TestQuestion> l) {
        String c = "PYTHON";
        l.add(q(c, "EASY", "What is the output of print(type([]))?", "<class 'tuple'>", "<class 'dict'>", "<class 'list'>", "<class 'set'>", 2,
                "[] is an empty list, so its type is list."));
        l.add(q(c, "EASY", "Which keyword is used to define a function in Python?", "function", "def", "fun", "define", 1,
                "Functions are defined with def."));
        l.add(q(c, "EASY", "Which of these data types is immutable?", "tuple", "list", "dict", "set", 0,
                "A tuple cannot be changed after it is created. Lists, dicts and sets can."));
        l.add(q(c, "EASY", "What does len(\"hello\") return?", "Error", "4", "6", "5", 3,
                "The string has 5 characters."));
        l.add(q(c, "EASY", "What is the output of print(2 ** 3)?", "6", "9", "8", "23", 2,
                "** is the power operator, so 2 ** 3 is 8."));
        l.add(q(c, "EASY", "How do you start a single line comment in Python?", "#", "//", "/*", "--", 0,
                "A comment starts with the # symbol."));
        l.add(q(c, "EASY", "Which method adds an item at the end of a list?", "add()", "push()", "append()", "insert_end()", 2,
                "list.append(x) adds x at the end."));
        l.add(q(c, "EASY", "What is the output of print(\"a\" * 3)?", "a3", "Error", "3a", "aaa", 3,
                "A string multiplied by an int repeats the string."));
        l.add(q(c, "EASY", "Which keyword is used to handle exceptions in Python?", "except", "catch", "rescue", "handle", 0,
                "Python uses try and except to handle errors."));
        l.add(q(c, "MEDIUM", "What does range(3) produce?", "1, 2, 3", "0, 1, 2, 3", "1, 2", "0, 1, 2", 3,
                "range(3) starts at 0 and stops before 3."));
        l.add(q(c, "EASY", "Which data type stores key-value pairs?", "list", "tuple", "dict", "set", 2,
                "A dict (dictionary) maps keys to values."));
        l.add(q(c, "MEDIUM", "What is the value of bool(\"\")?", "True", "False", "None", "Error", 1,
                "An empty string is falsy, so bool(\"\") is False."));
    }

    private static void cpp(List<TestQuestion> l) {
        String c = "CPP";
        l.add(q(c, "EASY", "Which operator is used to access a member through a pointer to an object?", ".", "::", "->", "&", 2,
                "ptr->member is the same as (*ptr).member."));
        l.add(q(c, "EASY", "Which header file is needed to use cout?", "<stdio.h>", "<iostream>", "<conio.h>", "<string.h>", 1,
                "cout and cin are declared in <iostream>."));
        l.add(q(c, "MEDIUM", "What is sizeof(char) in C++?", "1 byte", "2 bytes", "4 bytes", "Depends on the compiler", 0,
                "The C++ standard defines sizeof(char) as exactly 1."));
        l.add(q(c, "EASY", "Which operator allocates memory dynamically in C++?", "alloc", "create", "make", "new", 3,
                "new allocates memory on the heap. Free it with delete."));
        l.add(q(c, "MEDIUM", "What is the output of cout << 7 / 2;", "3.5", "4", "3", "3.0", 2,
                "Both operands are int, so the result is integer division: 3."));
        l.add(q(c, "EASY", "Which feature allows functions with the same name but different parameters?", "Overriding", "Inheritance", "Encapsulation", "Overloading", 3,
                "Function overloading: same name, different parameter lists."));
        l.add(q(c, "MEDIUM", "In int &r = x; what does the & mean?", "Pointer", "Reference", "Address-of", "Bitwise AND", 1,
                "Here & declares a reference: r is another name for x."));
        l.add(q(c, "EASY", "What is the default access specifier of members in a C++ class?", "protected", "public", "internal", "private", 3,
                "Class members are private by default. Struct members are public by default."));
        l.add(q(c, "MEDIUM", "Which STL container stores unique elements in sorted order?", "vector", "list", "set", "queue", 2,
                "std::set keeps unique elements sorted."));
        l.add(q(c, "EASY", "Which keyword is used to declare a constant variable?", "final", "const", "static", "constant", 1,
                "const makes a variable read-only after initialization."));
        l.add(q(c, "MEDIUM", "What is the name of a destructor?", "The class name with ~ in front", "The class name with ! in front", "destroy()", "delete()", 0,
                "A destructor is written as ~ClassName() and runs when the object is destroyed."));
        l.add(q(c, "EASY", "Which loop always runs its body at least once?", "for", "while", "foreach", "do-while", 3,
                "do-while checks the condition after running the body."));
    }

    private static void sql(List<TestQuestion> l) {
        String c = "SQL";
        l.add(q(c, "EASY", "Which command is used to read data from a table?", "SELECT", "GET", "FETCH", "OPEN", 0,
                "SELECT retrieves rows from one or more tables."));
        l.add(q(c, "EASY", "Which clause filters rows before they are grouped?", "HAVING", "ORDER BY", "WHERE", "GROUP BY", 2,
                "WHERE filters rows. HAVING filters groups after GROUP BY."));
        l.add(q(c, "EASY", "Which keyword removes duplicate rows from the result?", "UNIQUE", "DIFFERENT", "REMOVE", "DISTINCT", 3,
                "SELECT DISTINCT returns each different row only once."));
        l.add(q(c, "EASY", "Which function counts the number of rows?", "SUM()", "COUNT()", "TOTAL()", "NUMBER()", 1,
                "COUNT(*) returns the number of rows."));
        l.add(q(c, "EASY", "Which statement adds a new row to a table?", "UPDATE", "ADD ROW", "NEW", "INSERT INTO", 3,
                "INSERT INTO table (columns) VALUES (...) adds a row."));
        l.add(q(c, "MEDIUM", "Which JOIN returns only the rows that match in both tables?", "INNER JOIN", "LEFT JOIN", "RIGHT JOIN", "FULL JOIN", 0,
                "INNER JOIN keeps only matching rows from both tables."));
        l.add(q(c, "EASY", "What is a PRIMARY KEY?", "A column that allows duplicate values", "A column that uniquely identifies each row and cannot be NULL", "A link between two databases", "A backup copy of a table", 1,
                "A primary key identifies each row uniquely and cannot be NULL."));
        l.add(q(c, "EASY", "Which clause sorts the result?", "SORT BY", "ARRANGE", "ORDER BY", "GROUP BY", 2,
                "ORDER BY column ASC or DESC sorts the result."));
        l.add(q(c, "MEDIUM", "Which command removes a table completely, with its structure?", "DELETE", "DROP TABLE", "REMOVE", "TRUNCATE", 1,
                "DROP TABLE deletes the table. TRUNCATE only empties it."));
        l.add(q(c, "MEDIUM", "Which clause filters groups after GROUP BY?", "LIMIT", "FILTER", "WHERE", "HAVING", 3,
                "HAVING works on grouped results, for example HAVING COUNT(*) > 5."));
        l.add(q(c, "EASY", "What does SELECT * FROM users LIMIT 5; return (in MySQL)?", "The last 5 rows", "Only the 5th row", "The first 5 rows", "5 columns", 2,
                "LIMIT 5 returns at most the first 5 rows."));
        l.add(q(c, "EASY", "Which operator is used for pattern matching in text?", "LIKE", "MATCH", "SAME", "EQUALS", 0,
                "LIKE 'A%' matches text that starts with A."));
    }
}